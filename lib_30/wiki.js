import { CardImageFactory } from 'https://cdn.jsdelivr.net/gh/tdmurtmub/card_image_factory_js@0.2.0/factory.min.js';
import { updateTabletopAds } from './cards/tabletop/tabletop.js';

/**
* Extracts query parameters from a URI string.
*/
export function getUrlParameters(uri) {
  const queryString = uri.replace(/^.*\?/, '');
  const params = new URLSearchParams(queryString);
  const result = {};
  for (const [key, value] of params) {
    result[key] = value;
  }
  return result;
}

/**
 * Gets a specific URL parameter.
 */
export function getUrlParameter(uri, key) {
  return getUrlParameters(uri)[key];
}

/**
 * Implements the HostWindow interface for browser `window` interaction.
 */
export class WikiHostWindow {
  alert(message) {
    return window.alert(message);
  }

  confirm(message) {
    return window.confirm(message);
  }

  get outerHeight() { return window.outerHeight; }
  get outerWidth() { return window.outerWidth; }
  get innerHeight() { return window.innerHeight; }
  get innerWidth() { return window.innerWidth; }

  get animationFrame() {
    return new Promise((resolve) => window.requestAnimationFrame(resolve));
  }
}

/**
 * Implements the HostDocument interface for DOM manipulation.
 */
export class WikiHostDocument {
  getElementById(id) {
    return document.getElementById(id);
  }

  createElement(tagName) {
    return document.createElement(tagName);
  }
}

/**
 * Implements the Host interface for the wiki game environment.
 */
export class WikiHost {
  constructor() {
    this._window = new WikiHostWindow();
    this._document = new WikiHostDocument();
  }

  get window() { return window; }

  get hostWindow() { return this._window; }

  get document() { return document; }

  get hostDocument() { return this._document; }
}

export let cardFactoryInstance; // NOTE: Hack code smell

/**
 * Base class for the Wiki Application.
 */
export class WikiApp extends WikiHost {
  constructor() {
    super();
    this._tabletop = null;
    this._storage = {};
  }

  get tabletop() {
    return this._tabletop;
  }
  set tabletop(value) {
    this._tabletop = value;
  }

  get storage() {
    return this._storage;
  }
  set storage(value) {
    this._storage = value;
  }

  async initializeBase(tabletop, storage, { useEnhancedCardImage = false } = {}) {
    this._tabletop = tabletop;
    this._storage = storage;

    cardFactoryInstance = new CardImageFactory(
      { showExtraSuitIcon: useEnhancedCardImage });

    await cardFactoryInstance.initialize(
      // Override face-card images here!
    );

    return true;
  }

  confirm(text) {
    return window.confirm(text);
  }
}

export function onWindowResized(tabletop) {
  const viewport = document.getElementById('wiki_id_viewport');
  const canvas = document.getElementById('wiki_id_tabletop');
  canvas.width = viewport.clientWidth;
  canvas.height = viewport.clientHeight;
  tabletop.onResized(canvas.width, canvas.height);
  if (tabletop.game) {
    updateTabletopAds(tabletop);
  }
}
