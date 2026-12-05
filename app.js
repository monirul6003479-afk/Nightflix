const $ = s => document.querySelector(s);
const loginModal = $("#loginModal"), adminModal = $("#adminModal");
$("#year").textContent = new Date().getFullYear();
function show(el){el.classList.remove("hidden")}
function hide(el){el.classList.add("hidden")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>{hide(loginModal);hide(adminModal)}));
$("#ownerBtn").addEventListener("click", async()=>{
  const r=await fetch("/api/me"); const d=await r.json();
  if(d.owner){await openAdmin()}else show(loginModal);
});
$("#loginForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#loginError").textContent="";
  const r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("#password").value})});
  const d=await r.json();if(!r.ok){$("#loginError").textContent=d.error;return}
  hide(loginModal);$("#password").value="";await openAdmin();
});
async function openAdmin(){show(adminModal);await refreshAdmin()}
async function refreshAdmin(){
  const [s,v]=await Promise.all([fetch("/api/admin/stats"),fetch("/api/videos")]);
  if(!s.ok){hide(adminModal);show(loginModal);return}
  const stats=await s.json(), videos=await v.json();
  $("#statVideos").textContent=stats.totalVideos;$("#statViews").textContent=stats.totalViews;
  $("#manageList").innerHTML=videos.length?videos.map(x=>`<div class="manage-item"><span>${escapeHtml(x.title)} · ${x.views} views</span><button class="delete" data-id="${x.id}">Delete</button></div>`).join(""):"<p class='muted'>No videos uploaded yet.</p>";
  document.querySelectorAll(".delete").forEach(b=>b.addEventListener("click",async()=>{
    if(!confirm("Delete this video?"))return;
    const r=await fetch("/api/videos/"+b.dataset.id,{method:"DELETE"});
    if(r.ok){await refreshAdmin();await loadVideos()}
  }));
}
$("#uploadForm").addEventListener("submit",async e=>{
  e.preventDefault();$("#uploadError").textContent="";
  const btn=$("#uploadBtn");btn.disabled=true;btn.textContent="Uploading…";
  try{
    const r=await fetch("/api/upload",{method:"POST",body:new FormData(e.target)});
    const d=await r.json();if(!r.ok)throw new Error(d.error);
    e.target.reset();await refreshAdmin();await loadVideos();
    $("#uploadError").style.color="#a8f06a";$("#uploadError").textContent="Video uploaded successfully.";
  }catch(err){$("#uploadError").style.color="#ff8d8d";$("#uploadError").textContent=err.message}
  finally{btn.disabled=false;btn.textContent="Upload video"}
});
$("#logoutBtn").addEventListener("click",async()=>{await fetch("/api/logout",{method:"POST"});hide(adminModal)});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function loadVideos(){
  const r=await fetch("/api/videos"), videos=await r.json();
  $("#videoCount").textContent=videos.length+" videos";
  $("#videoGrid").innerHTML=videos.length?videos.map(v=>`<article class="video-card"><video controls preload="metadata" src="${v.url}" data-id="${v.id}"></video><div class="video-info"><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.description||"")}</p><div class="video-meta">${v.views} views · ${new Date(v.createdAt).toLocaleDateString()}</div></div></article>`).join(""):"<div class='empty'><h3>No videos yet</h3><p>Check back soon — new videos will appear here.</p></div>";
  document.querySelectorAll(".video-card video").forEach(video=>{
    let counted=false;video.addEventListener("play",async()=>{
      if(counted)return;counted=true;
      const r=await fetch("/api/videos/"+video.dataset.id+"/view",{method:"POST"});
      if(r.ok){const d=await r.json();video.parentElement.querySelector(".video-meta").textContent=d.views+" views"}
    });
  });
}
loadVideos();