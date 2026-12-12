// Small browser-side helpers.
// Since this repo does not bundle modules, we expose helpers on `window`.
window.Utils = window.Utils || {};

window.Utils.debounce = function debounce(fn, delayMs) {
  let t = null;
  return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), delayMs);
  };
};

