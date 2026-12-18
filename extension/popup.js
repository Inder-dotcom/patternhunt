document.getElementById('f').addEventListener('submit', e => {
  e.preventDefault();
  const q = document.getElementById('q').value.trim();
  if (q) chrome.tabs.create({ url: `https://playgroundpage.github.io/patternhunt/?q=${encodeURIComponent(q)}` });
});
