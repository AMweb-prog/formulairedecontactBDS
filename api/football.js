const { send, database, withOrigin, replyError } = require('./_lib');
module.exports=async function(req,res){
  if(req.method==='GET'){
    const from=String(req.query?.from||'');if(!/^\d{4}-\d\d-\d\d$/.test(from))return send(res,400,{error:'Semaine invalide.'});
    const end=new Date(`${from}T12:00:00Z`);end.setUTCDate(end.getUTCDate()+7);
    try{const rows=await database(`football_slots?select=id,date,starts_at,ends_at,status&date=gte.${from}&date=lt.${end.toISOString().slice(0,10)}&order=date.asc,starts_at.asc`);return send(res,200,{slots:rows.map(x=>({id:x.id,date:x.date,start:String(x.starts_at).slice(0,5),end:String(x.ends_at).slice(0,5),status:x.status}))})}catch(e){return replyError(res,e)}
  }
  if(req.method!=='POST')return send(res,405,{error:'Méthode non autorisée.'},{Allow:'GET, POST'});if(!withOrigin(req,res))return;
  const d=req.body||{},institution=String(d.institution||'').trim(),responsible=String(d.responsible||'').trim(),phone=String(d.phone||'').trim(),email=String(d.email||'').trim();
  if(d.consent!==true||!institution||!responsible||!phone||institution.length>140||responsible.length>120||phone.length>30||email.length>160||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return send(res,400,{error:'Vérifiez les champs obligatoires et votre accord.'});
  try{const claimed=await database('rpc/reserve_football_slot',{method:'POST',body:JSON.stringify({p_slot_id:d.slotId,p_institution:institution,p_responsible:responsible,p_phone:phone,p_email:email})});if(claimed!==true)return send(res,409,{error:'Ce créneau vient d’être réservé ou n’est plus disponible.'});return send(res,201,{ok:true})}catch(e){return replyError(res,e)}
};
