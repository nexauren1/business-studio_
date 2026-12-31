import { dictionaries, wordMaps, supportedLanguages } from "./i18n-data.js";
import { legalDictionaries } from "./legal-translations.js";

const brandPairs = [
  ["business.nexaurenstory.com","__BS_BUSINESS_DOMAIN__"],
  ["Business Studio","__BS_BRAND_UPPER__"],["business studio","__BS_BRAND_LOWER__"],
  ["Nexauren","__BS_NEXAUREN__"],["Firebase Authentication","__BS_FIREBASE__"],
  ["Firebase","__BS_FIREBASE_SHORT__"],["Cloudflare","__BS_CLOUDFLARE__"],
  ["Google","__BS_GOOGLE__"],["PDF","__BS_PDF__"],["D1","__BS_D1__"]
];
function protect(text){let value=text;for(const [brand,token] of brandPairs)value=value.split(brand).join(token);return value;}
function restore(text){let value=text;for(const [brand,token] of brandPairs)value=value.split(token).join(brand);return value;}

export function translateText(text,locale){
 const raw=String(text??"");
 const leading=(raw.match(/^\s*/) || [""])[0];
 const trailing=(raw.match(/\s*$/) || [""])[0];
 let value=protect(raw.slice(leading.length,raw.length-trailing.length || undefined));
 if(!supportedLanguages.includes(locale)||locale==="en")return restore(leading+value+trailing);
 const phrases={...(dictionaries[locale]||{}),...(legalDictionaries[locale]||{})};
 const phraseEntries=Object.entries(phrases).map(([key,translation])=>[protect(key.trim()),protect(translation.trim())]);
 let phraseMatched=false;
 for(const [key,translation] of phraseEntries.sort((a,b)=>b[0].length-a[0].length)){
  if(!key)continue;
  if(key.trim().length<=4){
   if(value===key.trim()){value=translation.trim();phraseMatched=true;}
   continue;
  }
  if(/^[A-Za-z]+$/.test(key)){
   const matcher=new RegExp('(^|[^A-Za-z0-9])('+key+')(?=$|[^A-Za-z0-9])','g');
   const translated=value.replace(matcher,(whole,before)=>before+translation);
   if(translated!==value){value=translated;phraseMatched=true;}
  }else{
   const translated=value.split(key).join(translation);
   if(translated!==value){value=translated;phraseMatched=true;}
  }
 }
 const words=wordMaps[locale]||{};
 const wordCount=(value.match(/\S+/g)||[]).length;
 if(!phraseMatched && wordCount<=4){
  value=value.replace(/\b[A-Za-z][A-Za-z'-]*\b/g,token=>{
   const translated=words[token.toLowerCase()];if(!translated)return token;
   return token[0]===token[0].toUpperCase()?translated.charAt(0).toUpperCase()+translated.slice(1):translated;
  });
 }
 return restore(leading+value+trailing);
}
export function getLocalePath(pathname,locale,origin=""){
 const clean=pathname.replace(/^\/(pt|es|fr|zh)(?=\/|$)/,"")||"/";
 const normalized=clean.startsWith("/")?clean:"/"+clean;
 const path=locale==="en"?normalized:"/"+locale+(normalized==="/"?"/":normalized);
 return origin+path;
}

function translateJson(value,locale,publicUrl){
 if(Array.isArray(value))return value.map(item=>translateJson(item,locale,publicUrl));
 if(value&&typeof value==="object"){
  const out={};
  for(const [key,child] of Object.entries(value)){
   if(key==="url"&&typeof child==="string"&&publicUrl){
    try{
     const parsed=new URL(child);
     out[key]=parsed.origin===publicUrl.origin
      ? getLocalePath(parsed.pathname,locale,parsed.origin)+parsed.search+parsed.hash
      : child;
    }catch{out[key]=child;}
   }else if(["@context","@type","@id","image","logo","priceCurrency","operatingSystem","applicationCategory"].includes(key)){
    out[key]=child;
   }else{
    out[key]=translateJson(child,locale,publicUrl);
   }
  }
  return out;
 }
 return typeof value==="string"?translateText(value,locale):value;
}

export function translateHtml(html,locale,publicUrl){
 if(!dictionaries[locale])return html;
 let output=html;
 if(locale!=="en"){
  output=output.replace(/<a\b([^>]*)href=(["'])(\/[^"']*)\2([^>]*)>/gi,(whole,before,quote,href,after)=>{
   if(href.startsWith("//")||href.startsWith("/assets/")||href.startsWith("/api/")||href.startsWith("/favicon"))return whole;
   const path=href.split(/[?#]/)[0];
   const suffix=href.slice(path.length);
   const first=path.split("/")[1];
   if(["pt","es","fr","zh"].includes(first))return whole;
   return "<a"+before+"href="+quote+getLocalePath(path,locale)+suffix+quote+after+">";
  });
 }

 output=output.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,(whole,json)=>{
  try{return whole.replace(json,JSON.stringify(translateJson(JSON.parse(json),locale,publicUrl)));}catch{return whole;}
 });
 const protectedBlocks=[];
 output=output.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi,block=>{
  const token="__BS_PROTECTED_BLOCK_"+protectedBlocks.length+"__";protectedBlocks.push(block);return token;
 });
 output=output.replace(/>([^<>]+)</g,(whole,text)=>">"+translateText(text,locale)+"<");
 output=output.replace(/\b(placeholder|aria-label|alt|title|content|value)=(["'])(.*?)\2/gi,
  (whole,attr,quote,value)=>{
   if (attr.toLowerCase()==="content" && /^(https?:\/\/|mailto:|tel:)/i.test(value.trim())) return whole;
   return attr+"="+quote+translateText(value,locale)+quote;
  });
 output=output.replace(/<html([^>]*)>/i,(whole,attrs)=>{
  const lang=locale==="zh"?"zh-CN":locale;
  return "<html"+attrs.replace(/\slang=["'][^"']*["']/i,"")+' lang="'+lang+'">';
 });
 const og=({pt:"pt_PT",es:"es_ES",fr:"fr_FR",zh:"zh_CN"})[locale]||"en_US";
 output=output.replace(/<\/head>/i,'<meta property="og:locale" content="'+og+'"><meta name="bs-server-locale" content="'+locale+'"></head>');
 protectedBlocks.forEach((block,index)=>{output=output.replace("__BS_PROTECTED_BLOCK_"+index+"__",block);});
 return output;
}
