import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const $ = (id) => document.getElementById(id);
const notice = document.querySelector(".notice");
const tbody = $("rows");
const stats = [...document.querySelectorAll(".main > .stats .stat strong")].slice(0, 4);

function setNotice(message, error = false) {
  notice.textContent = message;
  notice.style.background = error ? "#fff0f0" : "#fbf7ee";
  notice.style.color = error ? "#9b3333" : "#725b2f";
}
function clearRows() {
  tbody.replaceChildren();
  stats.forEach((el) => { el.textContent = "—"; });
  $("count").textContent = "Aguardando conexão";
}
let config;
try {
  config = await import("./supabase-config.js");
} catch {
  clearRows();
  setNotice("Conexão pendente: copie prototype/supabase-config.example.js para prototype/supabase-config.js e preencha a URL e a chave pública do Supabase.");
}
if (config && config.SUPABASE_URL && config.SUPABASE_ANON_KEY &&
    !config.SUPABASE_URL.includes("SEU-PROJETO") &&
    !config.SUPABASE_ANON_KEY.includes("SUA_CHAVE")) {
  const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const auth = document.createElement("section");
  auth.className = "panel";
  auth.style.cssText = "padding:14px 16px;margin-bottom:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap";
  auth.innerHTML = '<strong style="color:#0A1A3C">Acesso seguro</strong><input id="authEmail" type="email" placeholder="E-mail" autocomplete="username" style="padding:9px;border:1px solid #e8eaf0;border-radius:8px"><input id="authPass" type="password" placeholder="Senha" autocomplete="current-password" style="padding:9px;border:1px solid #e8eaf0;border-radius:8px"><button id="authIn" class="btn primary">Entrar</button><button id="authUp" class="btn secondary">Criar conta</button><button id="authOut" class="btn secondary" hidden>Sair</button><span id="authState" class="sub">Entre para carregar seus registros.</span>';
  notice.after(auth);

  function setAuthState(session) {
    $("authState").textContent = session ? "Conectado: " + session.user.email : "Sessão encerrada";
    $("authIn").hidden = !!session;
    $("authUp").hidden = !!session;
    $("authEmail").hidden = !!session;
    $("authPass").hidden = !!session;
    $("authOut").hidden = !session;
  }

  async function promote(companyId, button) {
    button.disabled = true;
    const { error } = await supabase.from("crm_leads").upsert(
      { company_id: companyId, stage: "Novo", priority: "Média" },
      { onConflict: "owner_id,company_id" }
    );
    if (error) setNotice("Falha ao promover empresa: " + error.message, true);
    else {
      setNotice("Empresa adicionada ao pipeline do CRM.");
      button.textContent = "No pipeline";
    }
    button.disabled = false;
  }

  function applyFilters() {
    const term = $("q").value.trim().toLocaleLowerCase("pt-BR");
    let visible = 0;
    [...tbody.rows].forEach((row) => {
      const match = (!term || row.dataset.search.includes(term)) &&
        (!$("segment").value || row.dataset.segment === $("segment").value) &&
        (!$("priority").value || row.dataset.priority === $("priority").value);
      row.hidden = !match;
      if (match) visible++;
    });
    $("empty").style.display = visible ? "none" : "block";
    $("count").textContent = visible + " empresa(s) visível(is) do Supabase";
  }
  $("q").addEventListener("input", applyFilters);
  $("segment").addEventListener("change", applyFilters);
  $("priority").addEventListener("change", applyFilters);
  $("reset").addEventListener("click", () => {
    $("q").value = "";
    $("segment").value = "";
    $("priority").value = "";
    applyFilters();
  });

  async function loadCompanies() {
    const { data, error } = await supabase.from("companies")
      .select("id,legal_name,trade_name,city,state,segment,digital_presence_score,cnpj")
      .order("created_at", { ascending: false }).limit(100);
    if (error) {
      setNotice("Não foi possível carregar empresas: " + error.message, true);
      return;
    }
    tbody.replaceChildren();
    for (const company of (data || [])) {
      const row = document.createElement("tr");
      row.dataset.search = [company.legal_name, company.trade_name, company.city,
        company.state, company.segment, company.cnpj].filter(Boolean).join(" ").toLocaleLowerCase("pt-BR");
      row.dataset.segment = company.segment || "";
      row.dataset.priority = "media";
      const cells = [
        [company.trade_name || company.legal_name, company.cnpj ? "CNPJ " + company.cnpj : "Empresa cadastrada"],
        [(company.city || "Local não informado") + (company.state ? " · " + company.state : "")],
        [company.segment || "Não classificado"],
        [company.digital_presence_score == null ? "Não calculado" : company.digital_presence_score + "/100"],
        ["Base cadastrada"]
      ];
      cells.forEach((value, index) => {
        const td = document.createElement("td");
        if (index === 0) {
          const name = document.createElement("div");
          name.className = "company";
          name.textContent = value[0];
          const sub = document.createElement("div");
          sub.className = "sub";
          sub.textContent = value[1];
          td.append(name, sub);
        } else {
          td.textContent = value[0];
          if (index === 3) td.className = "score";
        }
        row.append(td);
      });
      const actionCell = document.createElement("td");
      const promoteButton = document.createElement("button");
      promoteButton.className = "btn secondary";
      promoteButton.textContent = "Promover ao CRM";
      promoteButton.addEventListener("click", () => promote(company.id, promoteButton));
      actionCell.append(promoteButton);
      row.append(actionCell);
      tbody.append(row);
    }

    const { count: leadsCount, error: leadsError } = await supabase.from("crm_leads").select("*", { count: "exact", head: true });
    const { count: runsCount, error: runsError } = await supabase.from("discovery_runs").select("*", { count: "exact", head: true });
    stats[0].textContent = String((data || []).length);
    stats[1].textContent = leadsError ? "—" : String(leadsCount ?? 0);
    stats[2].textContent = runsError ? "—" : String(runsCount ?? 0);
    stats[3].textContent = "—";
    $("empty").textContent = "Nenhuma empresa cadastrada no banco.";
    $("empty").style.display = (data || []).length ? "none" : "block";
    $("count").textContent = (data || []).length + " empresa(s) carregada(s) do Supabase";
    setNotice("Banco conectado. Dados carregados com autenticação e políticas de acesso por usuário.");
  }

  $("authIn").addEventListener("click", async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("authEmail").value, password: $("authPass").value
    });
    if (error) setNotice("Falha no login: " + error.message, true);
  });
  $("authUp").addEventListener("click", async () => {
    const { error } = await supabase.auth.signUp({
      email: $("authEmail").value, password: $("authPass").value
    });
    if (error) setNotice("Não foi possível criar a conta: " + error.message, true);
    else setNotice("Cadastro enviado. Confirme o e-mail, se a confirmação estiver habilitada no Supabase.");
  });
  $("authOut").addEventListener("click", () => supabase.auth.signOut());

  supabase.auth.onAuthStateChange((_event, session) => {
    setAuthState(session);
    if (session) loadCompanies();
    else clearRows();
  });
  const { data: { session } } = await supabase.auth.getSession();
  setAuthState(session);
  if (session) await loadCompanies();
  else clearRows();

  const searchButton = document.createElement("button");
  searchButton.className = "btn primary";
  searchButton.textContent = "Registrar pesquisa";
  searchButton.title = "Registra uma solicitação pendente; a busca externa ainda depende do worker.";
  $("reset").before(searchButton);
  searchButton.addEventListener("click", async () => {
    const niche = prompt("Segmento ou nicho da pesquisa:");
    if (!niche) return;
    const city = prompt("Cidade:");
    if (!city) return;
    const state = (prompt("UF (ex.: SP):") || "SP").toUpperCase().slice(0, 2);
    const { error } = await supabase.from("discovery_runs").insert({ niche, city, state });
    if (error) setNotice("Não foi possível registrar a pesquisa: " + error.message, true);
    else {
      setNotice("Pesquisa registrada como pendente. A execução automática depende da instalação do worker e do provedor autorizado.");
      const { count } = await supabase.from("discovery_runs").select("*", { count: "exact", head: true });
      stats[2].textContent = String(count ?? 0);
    }
  });
}
