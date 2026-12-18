/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "91f3655af1744e5c6bf417288114f7aa"
  }, {
    "url": "pwa-512x512.png",
    "revision": "32bf1d5f6712383aef03f1d703d83389"
  }, {
    "url": "pwa-192x192.png",
    "revision": "33807ac17f980c14bb0f6036b33ea7fb"
  }, {
    "url": "index.html",
    "revision": "923a5413d99dfd7990103ed0951970e1"
  }, {
    "url": "icon.svg",
    "revision": "1b5adf14c9a48b94809aec4a234eb8e5"
  }, {
    "url": "favicon.ico",
    "revision": "8b0db2f8869d72c0e290266a97c49ecc"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "d27a61ce5b14b0083727c0780829e776"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-BfHVH6qf.js",
    "revision": null
  }, {
    "url": "assets/index-B8Zuei31.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "d27a61ce5b14b0083727c0780829e776"
  }, {
    "url": "favicon.ico",
    "revision": "8b0db2f8869d72c0e290266a97c49ecc"
  }, {
    "url": "icon.svg",
    "revision": "1b5adf14c9a48b94809aec4a234eb8e5"
  }, {
    "url": "pwa-192x192.png",
    "revision": "33807ac17f980c14bb0f6036b33ea7fb"
  }, {
    "url": "pwa-512x512.png",
    "revision": "32bf1d5f6712383aef03f1d703d83389"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "91f3655af1744e5c6bf417288114f7aa"
  }, {
    "url": "manifest.webmanifest",
    "revision": "c7429407529bff66761b3b278302045e"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
