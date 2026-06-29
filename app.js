// ---------- storage helpers ----------
const get = (k, d) => JSON.parse(localStorage.getItem(k)) || d;
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const $ = (id) => document.getElementById(id);
const symbols = { USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥" };

let users = get("users", []);
let session = get("session", null);
let signup = false;

// ---------- auth ----------
function showAuth() {
  $("app").classList.add("hidden");
  $("auth").classList.remove("hidden");
}
function showApp() {
  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("nav-user").textContent = session.name;
  applyTheme();
  render();
}
$("auth-switch").onclick = (e) => {
  e.preventDefault();
  signup = !signup;
  $("name-field").classList.toggle("hidden", !signup);
  $("auth-sub").textContent = signup ? "Create your account." : "Log in to manage your money.";
  $("auth-submit").textContent = signup ? "Sign up" : "Log in";
  $("auth-switch-text").textContent = signup ? "Have an account?" : "No account?";
  $("auth-switch").textContent = signup ? "Log in" : "Sign up";
};
$("auth-form").onsubmit = (e) => {
  e.preventDefault();
  const email = $("auth-email").value.trim();
  const pass = $("auth-pass").value;
  const err = $("auth-error");
  err.classList.add("hidden");
  if (signup) {
    if (users.some((u) => u.email === email)) return show(err, "Email already registered.");
    const u = { name: $("auth-name").value.trim() || "User", email, pass, currency: "USD", theme: "light" };
    users.push(u); set("users", users); session = u;
  } else {
    const u = users.find((x) => x.email === email && x.pass === pass);
    if (!u) return show(err, "Invalid email or password.");
    session = u;
  }
  set("session", session); showApp();
};
function show(el, msg) { el.textContent = msg; el.classList.remove("hidden"); }
$("logout-btn").onclick = () => { session = null; localStorage.removeItem("session"); showAuth(); };

// ---------- transactions ----------
const txKey = () => "tx_" + session.email;
let txs = [];
const fmt = (n) => symbols[session.currency] + Number(n).toFixed(2);

function render() {
  txs = get(txKey(), []);
  let inc = 0, exp = 0;
  txs.forEach((t) => (t.type === "income" ? (inc += +t.amount) : (exp += +t.amount)));
  $("s-balance").textContent = fmt(inc - exp);
  $("s-income").textContent = fmt(inc);
  $("s-expense").textContent = fmt(exp);
  $("s-count").textContent = txs.length;

  const q = $("search").value.toLowerCase();
  const tf = $("type-filter").value;
  const list = txs.filter((t) =>
    (tf === "all" || t.type === tf) &&
    (t.title.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q)));
  $("empty").classList.toggle("hidden", list.length > 0);
  $("tx-body").innerHTML = list.map((t) => `<tr>
    <td>${t.date}</td><td>${t.title}</td><td>${t.cat}</td>
    <td class="amt-${t.type}">${t.type === "income" ? "+" : "-"}${fmt(t.amount)}</td>
    <td><button class="del" data-id="${t.id}">🗑</button></td></tr>`).join("");
  document.querySelectorAll(".del").forEach((b) => (b.onclick = () => {
    txs = txs.filter((x) => x.id != b.dataset.id); set(txKey(), txs); render();
  }));
  chart(inc, exp);
}
$("search").oninput = render;
$("type-filter").onchange = render;

// add modal
$("open-add").onclick = () => { $("t-date").value = new Date().toISOString().slice(0, 10); $("add-modal").classList.remove("hidden"); };
$("add-close").onclick = () => $("add-modal").classList.add("hidden");
$("tx-form").onsubmit = (e) => {
  e.preventDefault();
  txs.push({ id: Date.now(), title: $("t-title").value, amount: $("t-amount").value, type: $("t-type").value, cat: $("t-cat").value, date: $("t-date").value });
  set(txKey(), txs); e.target.reset(); $("add-modal").classList.add("hidden"); render();
};

// reset
$("reset-btn").onclick = () => { if (confirm("Delete all transactions?")) { set(txKey(), []); render(); } };

// ---------- theme ----------
function applyTheme() {
  document.documentElement.setAttribute("data-theme", session.theme);
  $("theme-btn").classList.toggle("on", session.theme === "dark");
}
$("theme-btn").onclick = () => {
  session.theme = session.theme === "dark" ? "light" : "dark";
  saveUser(); applyTheme(); render();
};
function saveUser() { users = users.map((u) => (u.email === session.email ? session : u)); set("users", users); set("session", session); }

// ---------- settings ----------
$("settings-link").onclick = () => { $("set-name").value = session.name; $("set-currency").value = session.currency; $("settings").classList.remove("hidden"); };
$("set-close").onclick = () => $("settings").classList.add("hidden");
$("set-save").onclick = () => { session.name = $("set-name").value || session.name; session.currency = $("set-currency").value; saveUser(); $("nav-user").textContent = session.name; $("settings").classList.add("hidden"); render(); };

// ---------- chart ----------
let cashChart = null;
function chart(inc, exp) {
  const c = $("chart");
  if (cashChart) {
    cashChart.data.datasets[0].data = [inc, exp];
    cashChart.update();
    return;
  }
  cashChart = new Chart(c, {
    type: "bar",
    data: {
      labels: ["Income", "Expenses"],
      datasets: [{ data: [inc, exp], backgroundColor: ["#16a34a", "#dc2626"], borderRadius: 6 }],
    },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
  });
}

session ? showApp() : showAuth();
