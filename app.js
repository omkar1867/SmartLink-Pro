const STORAGE_KEY = "smartlinkpro_links_v1";
let qrGenerated = 0;
let currentQr = null;
let links = loadLinks();

function loadLinks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
function saveLinks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(links)); }
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function validUrl(value) {
  try { const u = new URL(value); return ["http:", "https:"].includes(u.protocol); }
  catch { return false; }
}
function slugify(value) {
  return value.trim().replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0,32);
}
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied to clipboard!"); }
  catch { toast("Copy is blocked by this browser. Select and copy the link."); }
}
function shortDisplay(item) { return item.shortUrl || `${location.origin}/#${item.alias}`; }
function dateDisplay(timestamp) {
  return new Date(timestamp).toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"});
}
function renderStats() {
  document.getElementById("totalLinks").textContent = links.length;
  document.getElementById("totalClicks").textContent = links.reduce((sum, x) => sum + (x.clicks || 0), 0);
  document.getElementById("totalQr").textContent = qrGenerated;
  document.getElementById("activeLinks").textContent = links.length;
}
function tableMarkup(items) {
  if (!items.length) return `<div class="empty-state">No links yet. Create your first short link above.</div>`;
  return `<table class="links-table"><thead><tr><th>LINK</th><th>CLICKS</th><th>CREATED</th><th>ACTIONS</th></tr></thead><tbody>${items.map(item => `
    <tr><td><a class="link-main" href="${escapeHtml(shortDisplay(item))}" target="_blank" rel="noopener" data-open="${escapeHtml(item.id)}">${escapeHtml(shortDisplay(item))}</a><span class="link-destination">${escapeHtml(item.destination)}</span></td>
    <td>${item.clicks || 0}</td><td>${dateDisplay(item.createdAt)}</td><td><div class="table-actions"><button class="small-btn" data-copy="${escapeHtml(item.id)}">Copy</button><button class="small-btn" data-delete="${escapeHtml(item.id)}">Delete</button></div></td></tr>`).join("")}</tbody></table>`;
}
function renderLinks() {
  document.getElementById("recentLinks").innerHTML = tableMarkup(links.slice(0,4));
  const search = (document.getElementById("linkSearch")?.value || "").toLowerCase();
  const filtered = links.filter(item => item.destination.toLowerCase().includes(search) || item.alias.toLowerCase().includes(search));
  document.getElementById("allLinks").innerHTML = tableMarkup(filtered);
  renderStats();
}
function addLink(destination, alias, shortUrl) {
  const item = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), destination, alias, shortUrl: shortUrl || "", clicks: 0, createdAt: Date.now() };
  links.unshift(item); saveLinks(); renderLinks(); return item;
}
async function shortenWithIsGd(url, alias) {
  const endpoint = new URL("https://is.gd/create.php");
  endpoint.searchParams.set("format", "json");
  endpoint.searchParams.set("url", url);
  if (alias) endpoint.searchParams.set("shorturl", alias);
  const response = await fetch(endpoint.toString());
  if (!response.ok) throw new Error("Shortening service unavailable");
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  if (!data.shorturl) throw new Error("No short URL returned");
  return data.shorturl;
}
document.getElementById("shortenForm").addEventListener("submit", async event => {
  event.preventDefault();
  const destination = document.getElementById("longUrl").value.trim();
  const alias = slugify(document.getElementById("customAlias").value);
  if (!validUrl(destination)) return toast("Enter a valid http or https URL.");
  if (alias && links.some(x => x.alias.toLowerCase() === alias.toLowerCase())) return toast("That alias is already saved here.");
  const button = document.getElementById("shortenBtn");
  button.disabled = true; button.textContent = "Creating link…";
  let shortUrl = "";
  try {
    shortUrl = await shortenWithIsGd(destination, alias);
    toast("Live short link created!");
  } catch (error) {
    // Fallback is a local preview alias; it is not a hosted redirect URL.
    shortUrl = `${location.origin}/#${alias || Math.random().toString(36).slice(2,8)}`;
    toast("Saved demo link. Live shortening was unavailable.");
  } finally {
    button.disabled = false; button.innerHTML = 'Create short link <span>→</span>';
  }
  const saved = addLink(destination, alias || shortUrl.split("/").pop(), shortUrl);
  document.getElementById("resultUrl").textContent = saved.shortUrl;
  document.getElementById("resultUrl").href = saved.shortUrl;
  document.getElementById("shortResult").classList.remove("hidden");
  document.getElementById("longUrl").value = "";
  document.getElementById("customAlias").value = "";
});
document.getElementById("copyResult").addEventListener("click", () => copyText(document.getElementById("resultUrl").textContent));
document.getElementById("linkSearch").addEventListener("input", renderLinks);
document.addEventListener("click", event => {
  const copyBtn = event.target.closest("[data-copy]");
  if (copyBtn) {
    const item = links.find(x => x.id === copyBtn.dataset.copy);
    if (item) copyText(shortDisplay(item));
  }
  const deleteBtn = event.target.closest("[data-delete]");
  if (deleteBtn) {
    links = links.filter(x => x.id !== deleteBtn.dataset.delete); saveLinks(); renderLinks(); toast("Link deleted.");
  }
  const openLink = event.target.closest("[data-open]");
  if (openLink) {
    const item = links.find(x => x.id === openLink.dataset.open);
    if (item) { item.clicks = (item.clicks || 0) + 1; saveLinks(); renderLinks(); }
  }
});

function switchView(view) {
  document.querySelectorAll(".view").forEach(el => el.classList.remove("active"));
  document.getElementById(`${view}View`).classList.add("active");
  document.querySelectorAll(".nav-item[data-view]").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  const titles = {dashboard:"Dashboard", links:"My Links", qr:"QR Generator", bio:"Bio Page"};
  document.getElementById("pageTitle").textContent = titles[view] || "Dashboard";
  document.getElementById("sidebar").classList.remove("open");
  if (view === "links") renderLinks();
}
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => switchView(button.dataset.go)));
document.getElementById("createLinkShortcut").addEventListener("click", () => {
  document.getElementById("longUrl").focus(); window.scrollTo({top:0,behavior:"smooth"});
});
document.getElementById("newLinkFromList").addEventListener("click", () => switchView("dashboard"));
document.getElementById("mobileMenu").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light"); localStorage.setItem("smartlinkpro_theme", document.body.classList.contains("light") ? "light" : "dark");
});
if (localStorage.getItem("smartlinkpro_theme") === "light") document.body.classList.add("light");

document.getElementById("qrForm").addEventListener("submit", event => {
  event.preventDefault();
  const value = document.getElementById("qrUrl").value.trim();
  if (!value) return;
  if (!window.QRCode) return toast("QR library could not load. Check your internet connection.");
  const size = Number(document.getElementById("qrSize").value);
  const preview = document.getElementById("qrPreview");
  preview.innerHTML = "";
  currentQr = new QRCode(preview, {text:value, width:size, height:size, colorDark:"#111827", colorLight:"#ffffff", correctLevel:QRCode.CorrectLevel.H});
  qrGenerated++;
  document.getElementById("totalQr").textContent = qrGenerated;
  document.getElementById("qrPreviewTitle").textContent = document.getElementById("qrLabel").value.trim() || "Your QR code";
  document.getElementById("qrPreviewDesc").textContent = value;
  document.getElementById("downloadQr").disabled = false;
  toast("QR code generated.");
});
document.getElementById("downloadQr").addEventListener("click", () => {
  const preview = document.getElementById("qrPreview");
  const image = preview.querySelector("img");
  const canvas = preview.querySelector("canvas");
  const data = image?.src || canvas?.toDataURL("image/png");
  if (!data) return toast("Generate a QR code first.");
  const a = document.createElement("a"); a.href = data; a.download = "smartlink-pro-qr.png"; a.click();
});

function updateBioPreview() {
  const name = document.getElementById("bioName").value.trim() || "Your Name";
  const desc = document.getElementById("bioDescription").value.trim();
  const rawLinks = document.getElementById("bioLinks").value.split("\n").map(line => line.trim()).filter(Boolean);
  const items = rawLinks.map(line => {
    const parts = line.split("|");
    const title = (parts[0] || "Link").trim();
    const url = (parts[1] || "").trim();
    if (!validUrl(url)) return null;
    return {title, url};
  }).filter(Boolean);
  const preview = document.getElementById("bioPreview");
  preview.innerHTML = `<div class="bio-avatar">${escapeHtml(name.slice(0,2).toUpperCase())}</div><h2>${escapeHtml(name)}</h2><p>${escapeHtml(desc)}</p><div class="bio-link-list">${items.map(x=>`<a href="${escapeHtml(x.url)}" target="_blank" rel="noopener">${escapeHtml(x.title)} ↗</a>`).join("") || "<p>No valid links added yet.</p>"}</div><small>Made with SmartLink Pro</small>`;
}
document.getElementById("bioForm").addEventListener("submit", event => { event.preventDefault(); updateBioPreview(); toast("Bio page preview updated."); });

renderLinks();
