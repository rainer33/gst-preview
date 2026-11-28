export const clone = value => structuredClone(value);
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid = () => crypto.randomUUID();
export function safeURL(value,{image=false,file=false}={}) {
 if(typeof value!=='string'||!value)return '';
 if(image&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value))return value;
 if(file&&/^data:(application\/pdf|image\/(png|jpeg|webp|gif));base64,[A-Za-z0-9+/=]+$/.test(value))return value;
 if(/^https:\/\//.test(value))return value;
 if(/^(assets|uploads)\/[a-zA-Z0-9_./-]+$/.test(value)&&!value.includes('..'))return value;
 return '';
}
export function validate(data){
 if(!data||data.schemaVersion!==1)throw Error('지원하지 않는 백업 형식입니다.');
 for(const key of ['settings','home'])if(!data[key]||typeof data[key]!=='object')throw Error(`${key} 정보가 없습니다.`);
 for(const key of ['notices','events','courses','people','pages','documents','terms','sources'])if(!Array.isArray(data[key]))throw Error(`${key} 목록이 올바르지 않습니다.`);
 const schemas={notices:['id','title','date','body','category'],events:['id','term','title','dateLabel','date','endDate'],courses:['id','term','day','time','title','instructor','room'],people:['id','name','group','role','photo'],pages:['id','title','body','source'],documents:['id','title','description','url','filename'],terms:['id','label','range'],sources:['url','title','importedAt']};
 for(const [key,fields] of Object.entries(schemas)){
  const ids=new Set();
  for(const row of data[key]){
   if(!row||typeof row!=='object')throw Error(`${key} 항목 오류`);
   for(const field of fields)if(typeof row[field]!=='string')throw Error(`${key}: ${field} 형식이 올바르지 않습니다.`);
   if('id'in row){if(!row.id||ids.has(row.id))throw Error('중복되거나 비어 있는 항목 ID입니다.');ids.add(row.id);}
   if('visible'in row&&typeof row.visible!=='boolean')throw Error('공개 설정 오류');
  }
 }
 for(const field of ['name','shortName','tagline','address','phone','email','logo'])if(typeof data.settings[field]!=='string')throw Error('학교 기본정보 형식 오류');
 for(const field of ['eyebrow','title','subtitle','intro','hero','buttonLabel','buttonPage'])if(typeof data.home[field]!=='string')throw Error('홈 화면 형식 오류');
 if(!data.settings.name.trim()||!data.home.title.trim())throw Error('학교 이름과 메인 제목을 입력하세요.');
 const termIds=new Set(data.terms.map(t=>t.id));
 for(const row of [...data.events,...data.courses])if(!termIds.has(row.term))throw Error('존재하지 않는 학기를 참조하고 있습니다.');
 for(const row of data.events){
  for(const field of ['date','endDate'])if(row[field]&&!/^\d{4}-\d{2}-\d{2}$/.test(row[field]))throw Error('날짜 형식이 올바르지 않습니다.');
  if(row.date&&row.endDate&&row.endDate<row.date)throw Error('종료일은 시작일보다 빠를 수 없습니다.');
 }
 if(new TextEncoder().encode(JSON.stringify(data)).length>8*1024*1024)throw Error('콘텐츠가 8MB를 넘었습니다. 첨부파일 크기를 줄여 주세요.');
 return data;
}
export function differences(before,after){
 const labels={settings:'학교 기본정보',home:'홈 화면',notices:'공지사항',events:'학사일정',courses:'시간표',people:'교직원',documents:'자료실',pages:'안내 페이지',terms:'학기'};
 return Object.keys(labels).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).map(k=>labels[k]);
}
export function mergeItem(data,key,item){const next=clone(data);const i=next[key].findIndex(x=>x.id===item.id);if(i<0)next[key].unshift(item);else next[key][i]=item;return validate(next);}
export const textHTML = text => String(text||'').split(/\n\s*\n/).map(p=>`<p>${escapeHTML(p).replace(/\n/g,'<br>')}</p>`).join('');
export function parseGitHubContent(body){return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/\s/g,'')),c=>c.charCodeAt(0))));}
