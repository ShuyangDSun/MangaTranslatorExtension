const scannedSources = new Set();

async function sendToBackend(src) {
  
}

function inspectImage(img) {
  if (!(img instanceof HTMLImageElement)) {
    return;
  }

  if (!img.complete || img.naturalWidth === 0) {
    img.addEventListener("load", () => inspectImage(img), { once: true });
    return;
  }

  const src = img.currentSrc || img.src;

  if (!src || scannedSources.has(src)) {
    return;
  }

  if (img.naturalWidth < 300 || img.naturalHeight < 300) {
    return;
  }

  scannedSources.add(src);
}

function scanImages() {
  document.querySelectorAll("img").forEach(inspectImage);
}

scanImages();

const observer = new MutationObserver(mutations => {
  for (const mutation of mutations) {
    if (mutation.type === "attributes" && mutation.target instanceof HTMLImageElement) {
      inspectImage(mutation.target);
      continue;
    }

    for (const node of mutation.addedNodes) {
      if (!(node instanceof Element)) continue;

      if (node.matches("img")) {
        inspectImage(node);
      } else if (target instanceof HTMLSourceElement) {
        const img = target.closest("picture")?.querySelector("img");
    
        if (img) {
          inspectImage(img);
        }
      }

      scanImages(node);
    }
  }
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["src", "srcset"]
});