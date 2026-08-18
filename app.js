const K="budget_v2";
let S=JSON.parse(localStorage.getItem(K)||"null")||{
  currency:"MVR",
  budget:10000,
  theme:"dark",
  cats:[
    ["🍔","Food",2000],
    ["🛒","Shopping",3000],
    ["🏠","Bills",4000],
    ["🚕","Transport",1000],
    ["📱","Phone",1000],
    ["🎮","Entertainment",1000],
    ["💊","Health",1000],
    ["📚","Education",1000],
    ["💼","Work",1000],
    ["📦","Other",1000]
  ],
  tx:[]
};

let kind="expense";

const incomeCats=[
  ["💰","Salary"],
  ["💼","Business"],
  ["🧑‍💻","Freelance"],
  ["🎁","Gift"],
  ["📦","Other"]
];

const today=()=>new Date().toISOString().slice(0,10);

const save=()=>localStorage.setItem(K,JSON.stringify(S));

const money=n=>S.currency+" "+Number(n||0).toLocaleString(undefined,{
  minimumFractionDigits:2,
  maximumFractionDigits:2
});

const $=x=>document.getElementById(x);

const esc=x=>String(x).replace(/[&<>"']/g,m=>({
  "&":"&amp;",
  "<":"&lt;",
  ">":"&gt;",
  '"':"&quot;",
  "'":"&#39;"
}[m]));

function month(){
  return today().slice(0,7);
}

function mts(){
  return S.tx.filter(x=>x.date.slice(0,7)==month());
}

function cats(){
  let list=kind==="income"?incomeCats:S.cats;

  $("category").innerHTML=list.map(x=>
    `<option value="${x[1]}">${x[0]} ${x[1]}</option>`
  ).join("");
}

function render(){
  document.body.classList.toggle("light",S.theme==="light");

  let d=new Date();

  $("monthTitle").textContent=d.toLocaleDateString(undefined,{
    month:"long",
    year:"numeric"
  });

  let t=mts();

  let i=t
    .filter(x=>x.kind==="income")
    .reduce((a,x)=>a+x.amount,0);

  let e=t
    .filter(x=>x.kind==="expense")
    .reduce((a,x)=>a+x.amount,0);

  let p=S.budget?Math.min(100,e/S.budget*100):0;

  $("balance").textContent=money(i-e);
  $("income").textContent=money(i);
  $("spent").textContent=money(e);
  $("budgetLabel").textContent=money(e)+" used of "+money(S.budget);
  $("budgetPct").textContent=p.toFixed(0)+"%";
  $("budgetBar").style.width=p+"%";

  let arr=[...t]
    .sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)
    .slice(0,10);

  $("recent").innerHTML=arr.length
    ?arr.map(tx).join("")
    :`<div class="empty">No transactions yet.<br>Tap + to add one.</div>`;

  $("recent").querySelectorAll(".tx").forEach(x=>
    x.onclick=()=>open(+x.dataset.id)
  );
}

function tx(t){
  return `<div class="tx" data-id="${t.id}">
    <div class="txicon">${t.icon}</div>
    <div class="txmain">
      <b>${esc(t.desc||t.cat)}</b>
      <small>${t.cat} · ${t.date}${t.rec?" · Monthly":""}</small>
    </div>
    <strong class="${t.kind==="income"?"green":"red"}">
      ${t.kind==="income"?"+":"-"}${money(t.amount)}
    </strong>
  </div>`;
}

function setKind(k){
  kind=k;

  $("exp").classList.toggle("sel",k==="expense");
  $("inc").classList.toggle("sel",k==="income");

  cats();
}

function open(id=null){
  $("txModal").classList.add("show");

  $("txId").value=id||"";
  $("delete").classList.toggle("hidden",!id);
  $("txTitle").textContent=id?"Edit Transaction":"Add Transaction";

  if(id){
    let t=S.tx.find(x=>x.id===id);

    $("amount").value=t.amount;
    $("desc").value=t.desc;
    $("date").value=t.date;
    $("recurring").checked=!!t.rec;

    setKind(t.kind);
    $("category").value=t.cat;
  }else{
    $("amount").value="";
    $("desc").value="";
    $("date").value=today();
    $("recurring").checked=false;

    setKind("expense");
    $("category").selectedIndex=0;
  }
}

function close(id){
  $(id).classList.remove("show");
}

function stats(){
  let t=mts().filter(x=>x.kind==="expense");

  let total=t.reduce((a,x)=>a+x.amount,0);
  let m={};

  t.forEach(x=>{
    m[x.cat]=(m[x.cat]||0)+x.amount;
  });

  let rows=Object.entries(m)
    .sort((a,b)=>b[1]-a[1]);

  $("page").innerHTML=
    `<h2>August Statistics</h2>
    <div class="card">
      <small>Total spent</small>
      <div class="big">${money(total)}</div>
    </div>`+

    (rows.length
      ?rows.map(([c,v])=>{
        let q=S.cats.find(x=>x[1]===c);

        return `<div class="stat">
          <div class="row">
            <span>${q?.[0]||"📦"} ${c}</span>
            <b>${money(v)}</b>
          </div>
          <div class="mini">
            <i style="width:${total?v/total*100:0}%"></i>
          </div>
        </div>`;
      }).join("")

      :`<div class="empty">No spending recorded this month.</div>`
    );

  $("pageModal").classList.add("show");
}

function budgets(){
  let t=mts().filter(x=>x.kind==="expense");
  let m={};

  t.forEach(x=>{
    m[x.cat]=(m[x.cat]||0)+x.amount;
  });

  $("page").innerHTML=
    `<h2>Category Budgets</h2>
    <p class="muted">Your category limits are editable below.</p>`+

    S.cats.map((c,n)=>{
      let v=m[c[1]]||0;
      let p=c[2]?Math.min(100,v/c[2]*100):0;

      return `<div class="budget">
        <div class="row">
          <span>${c[0]} ${c[1]}</span>
          <b>${money(v)} / ${money(c[2])}</b>
        </div>

        <div class="mini">
          <i style="width:${p}%"></i>
        </div>

        <input
          class="catbudget"
          data-i="${n}"
          type="number"
          min="0"
          step=".01"
          value="${c[2]}"
        >
      </div>`;
    }).join("");

  $("pageModal").classList.add("show");

  document.querySelectorAll(".catbudget").forEach(x=>
    x.onchange=e=>{
      S.cats[+e.target.dataset.i][2]=+e.target.value||0;
      save();
      budgets();
    }
  );
}

function all(){
  let arr=[...S.tx]
    .sort((a,b)=>b.date.localeCompare(a.date));

  $("page").innerHTML=
    `<h2>All Transactions</h2>
    <input id="search" placeholder="Search transactions">`+

    (arr.length
      ?arr.map(tx).join("")
      :`<div class="empty">No transactions.</div>`
    );

  $("pageModal").classList.add("show");

  document.querySelectorAll(".tx").forEach(x=>
    x.onclick=()=>{
      close("pageModal");
      open(+x.dataset.id);
    }
  );

  $("search").oninput=e=>{
    let q=e.target.value.toLowerCase();

    document.querySelectorAll("#page .tx").forEach(x=>{
      x.style.display=x.innerText.toLowerCase().includes(q)
        ?"flex"
        :"none";
    });
  };
}

cats();
render();

$("add").onclick=()=>open();

$("exp").onclick=()=>setKind("expense");

$("inc").onclick=()=>setKind("income");

$("txForm").onsubmit=e=>{
  e.preventDefault();

  let id=+$("txId").value;
  let c=$("category").value;

  let q=(kind==="income"?incomeCats:S.cats)
    .find(x=>x[1]===c)||["📦",c,0];

  let o={
    id:id||Date.now(),
    amount:+$("amount").value,
    kind,
    cat:c,
    icon:q[0],
    desc:$("desc").value,
    date:$("date").value,
    rec:$("recurring").checked
  };

  if(id){
    S.tx[S.tx.findIndex(x=>x.id===id)]=o;
  }else{
    S.tx.push(o);
  }

  save();
  close("txModal");
  render();
};

$("delete").onclick=()=>{
  let id=+$("txId").value;

  if(confirm("Delete this transaction?")){
    S.tx=S.tx.filter(x=>x.id!==id);
    save();
    close("txModal");
    render();
  }
};

document.querySelectorAll("[data-close]").forEach(x=>
  x.onclick=()=>close(x.dataset.close)
);

$("seeAll").onclick=all;

$("settings").onclick=()=>{
  $("monthly").value=S.budget;
  $("currency").value=S.currency;
  $("settingsModal").classList.add("show");
};

$("monthly").onchange=e=>{
  S.budget=+e.target.value||0;
  save();
  render();
};

$("currency").onchange=e=>{
  S.currency=e.target.value;
  save();
  render();
};

$("theme").onclick=()=>{
  S.theme=S.theme==="dark"?"light":"dark";
  save();
  render();
};

$("export").onclick=()=>{
  let a=document.createElement("a");

  a.href=URL.createObjectURL(
    new Blob(
      [JSON.stringify(S,null,2)],
      {type:"application/json"}
    )
  );

  a.download="budget-backup-"+today()+".json";
  a.click();
};

$("import").onchange=e=>{
  let r=new FileReader();

  r.onload=()=>{
    try{
      S=JSON.parse(r.result);
      save();
      render();
      alert("Backup imported.");
    }catch{
      alert("Invalid backup file.");
    }
  };

  r.readAsText(e.target.files[0]);
};

$("clear").onclick=()=>{
  if(confirm("Delete all your budget data?")){
    localStorage.removeItem(K);
    location.reload();
  }
};

document.querySelectorAll(".nav").forEach(b=>
  b.onclick=()=>{
    document.querySelectorAll(".nav")
      .forEach(x=>x.classList.remove("active"));

    b.classList.add("active");

    if(b.dataset.page==="stats")stats();
    if(b.dataset.page==="budget")budgets();
    if(b.dataset.page==="settings")$("settings").click();
    if(b.dataset.page==="home")render();
  }
);

if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js");
}
