// Right-click any picture: save it to your Patternhunt board, or find the pattern it shows.
// Right-click selected text: search Patternhunt for it. Nothing is read from the page beyond what you click.
const SITE = 'https://playgroundpage.github.io/patternhunt/';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'save', title: 'Save to Patternhunt', contexts: ['image'] });
  chrome.contextMenus.create({ id: 'like', title: 'Find patterns like this', contexts: ['image'] });
  chrome.contextMenus.create({ id: 'search', title: 'Search Patternhunt for “%s”', contexts: ['selection'] });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const src = info.srcUrl || '';
  // (Pictures by https address only: a data: or blob: picture can't travel in a link.)
  if ((info.menuItemId === 'save' || info.menuItemId === 'like') && !/^https:\/\//i.test(src)) {
    chrome.tabs.create({ url: `${SITE}?note=${encodeURIComponent('That picture has no web address to send: paste it into Patternhunt instead (Cmd/Ctrl+V).')}` });
    return;
  }
  const p = new URLSearchParams();
  if (info.menuItemId === 'save') {
    p.set('save', src);
    if (/^https?:\/\//i.test(info.pageUrl || '')) p.set('from', info.pageUrl);
    if (tab?.title) p.set('title', tab.title.slice(0, 200));
  } else if (info.menuItemId === 'like') p.set('like', src);
  else if (info.menuItemId === 'search') p.set('q', String(info.selectionText || '').trim().slice(0, 120));
  chrome.tabs.create({ url: `${SITE}?${p}` });
});
