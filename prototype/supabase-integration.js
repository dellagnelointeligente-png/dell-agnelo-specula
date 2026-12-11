import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const $ = (id) => document.getElementById(id);
const notice = document.querySelector(".notice");
const tbody = $("rows");
const stats = [...document.querySelectorAll(".stat strong")];
const setNotice = (message, error=false) => {
  notice.textContent = message;
  notice.style.background = error ? "#fff0f0" : "#fbf7ee";
  notice.style.color = error ? "#9b3333" : "#725b2f";
};
const clearDemo = () => {
  tbody.replaceChildren();
  stats.forEach(el => el.textContent = "—");
  $("count").textContent = "Aguardando conexão";
};
let config;
try { config = await import("./supabase-config.js"); }
catch { clearDemo(); setNotice("Conexão pendente: crie prototype/supabase-config.js com a URL e a chave pública (anon) do Supabase. Nenhum dado demonstrativo será tratado como real."); }
if (config && !String(config.SUPABASE_URL).includes("SEU-PROJETO") && !String(config.SUPABASE_ANON_KEY).includes("SUA_CHAVE")) {
  const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const auth = document.createElement("section");
  auth.className = "panel";
  auth.style.cssText = "padding:14px 16px;margin-bottom:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap";
  auth.innerHTML = '<strong style="color:#0A1A3C">Acesso seguro</strong><input id="authEmail" type="email" placeholder="E-mail" autocomplete="username" style="padding:9px;border:1px solid #e8eaf0;border-radius:8px"><input id="authPass" type="password" placeholder="Senha" autocomplete="current-password" style="padding:9px;border:1px solid #e8eaf0;border-radius:8px"><button id="authIn" class="btn primary">Entrar</button><button id="authUp" class="btn secondary">Criar conta</button><button id="authOut" class="btn secondary" hidden>Sair</button><span id="authState" class="sub">Entre para carregar seus registros.</span>';
  notice.after(auth);
  const setAuthState = (s) => { $("authState").textContent = s ? "Conectado: " + s.user.email : "Sessão encerrada"; $("authIn").hidden = !!s; $("authUp").hidden = !!s; $("authEmail").hidden = !!s; $("authPass").hidden = !!s; $("authOut").hidden = !s; };
  async function loadCompanies() {
    const { data, error } = await supabase.from("companies").select("id,legal_name,trade_name,city,state,segment,digital_presence_score,cnpj").order("created_at",{ascending:false}).limit(100);
    if (error) { setNotice("Não foi possível carregar empresas: " + error.message, true); return; }
    tbody.replaceChildren();
    for (const c of (data || [])) {
      const tr = document.createElement("tr");
      const values = [
        [c.trade_name || c.legal_name, c.cnpj ? "CNPJ " + c.cnpj : "Empresa cadastrada"],
        [(c.city || "Local não informado") + (c.state ? " · " + c.state : "")],
        [c.segment || "Não classificado"],
        [(c.digital_presence_score == null ? "Não calculado" : c.digital_presence_score + "/100")],
        ["Base cadastrada"],
        ["Promover ao CRM"]
      ];
      values.forEach((pair,i) => {
        const td = document.createElement("td");
        if (i===0) { const name=document.createElement("div"); name.className="company"; name.textContent=pair[0]; const sub=document.createElement("div"); sub.className="sub"; sub.textContent=pair[1]; td.append(name,sub); }
        else if (i===5) { const b=document.createElement("button"); b.className="btn secondary"; b.textContent=pair[0]; b.addEventListener("click",()=>promote(c.id,b)); td.append(b); }
        else { td.textContent=pair[0]; if(i===3) td.className="score"; }
        tr.append(td);
      });
      tbody.append(tr);
    }
    $("count").textContent = (data || []).length + " empresa(s) carregada(s) do Supabase";
    stats[0].textContent = String((data || []).length);
    const { count: leadCount } = await supabase.from("crm_leads").select("*",{count:"exact",head:true});
    stats[1].textContent = String(leadCount ?? 0);
    const { count: runCount } = await supabase.from("discovery_runs").select("*",{count:"exact",head:true});
    stats[2].textContent = String(runCount ?? 0);
    stats[3].textContent = "—";
    $("empty").style.display = (data || []).length ? "none" : "block";
    $("empty").textContent = "Nenhuma empresa cadastrada. A pesquisa automática será ativada após conectar um provedor de prospecção autorizado.";
    setNotice("Banco conectado. Registros carregados com autenticação e políticas de acesso por usuário.");
  }
  function applyFilters() {\n    const term = $("q").value.trim().toLocaleLowerCase("pt-BR");\n    let visible = 0;\n    [...tbody.rows].forEach(row => {\n      const match = (!term || row.dataset.search.includes(term)) && (!segment.value || row.dataset.segment === segment.value);\n      row.hidden = !match; if (match) visible++;\n    });\n    $("empty").style.display = visible ? "none" : "block";\n    $("count").textContent = visible + " empresa(s) visível(is) do Supabase";\n  }\n  $("q").addEventListener("input", applyFilters);\n  $("segment").addEventListener("change", applyFilters);\n  $("priority").addEventListener("change", applyFilters);\n  async function promote(companyId, button) {
    button.disabled = true;
    const { error } = await supabase.from("crm_leads").upsert({company_id:companyId,stage:"Novo",priority:"Média"},{onConflict:"owner_id,company_id"});
    if(error) setNotice("Falha ao promover empresa: "+error.message,true);
    else { setNotice("Empresa adicionada ao pipeline do CRM."); button.textContent="No pipeline"; }
    button.disabled=false;
  }
  $("authIn").addEventListener("click", async()=>{
    const {error}=await supabase.auth.signInWithPassword({email:$("authEmail").value,password:$("authPass").value});
    if(error) setNotice("Falha no login: "+error.message,true);
  });
  $("authUp").addEventListener("click", async()=>{
    const {error}=await supabase.auth.signUp({email:$("authEmail").value,password:$("authPass").value});
    if(error) setNotice("Não foi possível criar a conta: "+error.message,true);
    else setNotice("Cadastro enviado. Confirme o e-mail, se a confirmação estiver habilitada no Supabase.");
  });
  $("authOut").addEventListener("click",()=>supabase.auth.signOut());\n  $("reset").addEventListener("click",()=>{ $("q").value=""; $("segment").value=""; $("priority").value=""; applyFilters(); });
  supabase.auth.onAuthStateChange((_event,session)=>{setAuthState(session);if(session)loadCompanies();else clearDemo();});
  const {data:{session}}=await supabase.auth.getSession();
  setAuthState(session);
  if(session) await loadCompanies(); else clearDemo();
  // Registra uma solicitação de pesquisa. Um worker de backend ainda precisa executar
  // a consulta ao provedor e preencher companies/results.
  const searchButton=document.createElement("button");
  searchButton.className="btn primary";searchButton.textContent="Registrar pesquisa";
  searchButton.title="Cria uma solicitação pendente no banco; não executa busca externa ainda.";
  $("reset").before(searchButton);
  searchButton.addEventListener("click",async()=>{
    const niche=prompt("Segmento ou nicho da pesquisa:"); if(!niche) return;
    const city=prompt("Cidade:"); if(!city) return;
    const state=(prompt("UF (ex.: SP):")||"SP").toUpperCase().slice(0,2);
    const {error}=await supabase.from("discovery_runs").insert({niche,city,state,parameters:{requested_from:"prospector-radar-html"}});
    if(error) setNotice("Não foi possível registrar a pesquisa: "+error.message,true);
    else {setNotice("Pesquisa registrada como pendente. A execução automática depende da instalação do worker e do provedor autorizado.");const {count}=await supabase.from("discovery_runs").select("*",{count:"exact",head:true});stats[2].textContent=String(count??0);}
  });
}
