const toggle = document.querySelector("#translate-images");

chrome.storage.local.get({ translateImages: false }).then(({ translateImages }) => {
  toggle.checked = translateImages;
});

toggle.addEventListener("change", () => {
  void chrome.storage.local.set({ translateImages: toggle.checked });
});
