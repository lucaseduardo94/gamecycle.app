"use strict";
function matchesBoss(boss, query, map, difficulty) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = (boss.name + " " + boss.map).toLowerCase();
  return (!map || boss.map === map) &&
    (!difficulty || boss.difficulties.includes(difficulty)) &&
    terms.every(term => haystack.includes(term));
}
if (typeof module !== "undefined") module.exports = {matchesBoss};
if (typeof document !== "undefined") {
  const form = document.querySelector("#boss-filters");
  if (form) {
    const cards = [...document.querySelectorAll("[data-boss]")];
    const groups = [...document.querySelectorAll("[data-map-group]")];
    const update = () => {
      const query = form.elements.search.value;
      const map = form.elements.map.value;
      const difficulty = form.elements.difficulty.value;
      let count = 0;
      for (const el of cards) {
        const boss = {name:el.dataset.boss,map:el.dataset.map,difficulties:el.dataset.difficulties.split(",")};
        el.hidden = !matchesBoss(boss, query, map, difficulty);
        if (!el.hidden) count++;
      }
      for (const group of groups) group.hidden = !group.querySelector("[data-boss]:not([hidden])");
      document.querySelector("#boss-count").textContent = count + (count === 1 ? " encounter" : " encounters");
      document.querySelector("#no-bosses").hidden = count !== 0;
    };
    form.hidden = false;
    form.addEventListener("submit", event => event.preventDefault());
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("reset", () => queueMicrotask(update));
    update();
  }
}
