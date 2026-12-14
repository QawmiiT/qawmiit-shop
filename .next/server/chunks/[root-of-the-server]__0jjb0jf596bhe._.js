module.exports=[18384,a=>{"use strict";var b=a.i(32791),c=a.i(14507),d=a.i(36328);let e=a=>a.replace(/[<>&'"]/g,a=>({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"})[a]);a.s(["f",0,async function(){let[a,f]=await Promise.all([(0,b.H)(),(0,c.T)()]),g="https://ikroy.com",h=a=>a.startsWith("http")?a:g+a,i=a.map(a=>{let b=(0,d.L)(a);return`<item>
<g:id>${a.id}</g:id>
<g:title>${e(a.name)}</g:title>
<g:description>${e((a.short_desc||a.description||a.name).slice(0,4900))}</g:description>
<g:link>${g}/product/${encodeURI(a.slug)}</g:link>
${a.images[0]?`<g:image_link>${e(h(a.images[0]))}</g:image_link>`:""}
${a.images.slice(1,10).map(a=>`<g:additional_image_link>${e(h(a))}</g:additional_image_link>`).join("")}
<g:availability>${"pre_order"===a.availability?"preorder":"out_of_stock"===a.availability?"out of stock":"in_stock"===a.availability||a.stock>0||null!=a.track_inventory&&!Number(a.track_inventory)?"in stock":"out of stock"}</g:availability>
<g:condition>${"used"===a.item_condition?"used":"refurbished"===a.item_condition?"refurbished":"new"}</g:condition>
<g:price>${a.price} BDT</g:price>
${b<a.price?`<g:sale_price>${b} BDT</g:sale_price>`:""}
<g:brand>${e(a.brand_name||f.store.name)}</g:brand>
${a.category_name?`<g:product_type>${e(a.category_name)}</g:product_type>`:""}
</item>`}).join("\n");return`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${e(f.store.name)}</title><link>${g}</link><description>${e(f.store.tagline)}</description>
${i}
</channel></rss>`}])},36328,a=>{"use strict";a.s(["A",0,a=>a.toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}]+/gu,"-").replace(/^-+|-+$/g,"").slice(0,80)||`item-${Date.now()}`,"L",0,a=>a.sale_price&&a.sale_price>0&&a.sale_price<a.price?a.sale_price:a.price,"M",0,function(a){let b=(a||"").replace(/[^\d]/g,"");return(b=b.replace(/[০-৯]/g,a=>String("০১২৩৪৫৬৭৮৯".indexOf(a)))).startsWith("880")&&(b=b.slice(2)),b.startsWith("88")&&(b=b.slice(2)),/^01[3-9]\d{8}$/.test(b)?b:null},"Y",0,function(a,b){if(!a.enabled)return 0;let c=0;for(let d of a.tiers.split("\n")){let[a,e,f]=d.split("|").map(a=>a.trim());!a||b<Number(a)||(c=Math.max(c,("percent"===f?Math.round(b*Number(e)/100):Number(e))||0))}return Math.min(c,b)},"g",0,["cancelled","returned","fake","trash"],"v",0,["pending","processing","confirmed","ready","shipped","cancelled","hold","ship_later","delivered","returned","lost","fake","custom1","custom2","custom3","custom4","custom5","trash"]])},93695,(a,b,c)=>{b.exports=a.x("next/dist/shared/lib/no-fallback-error.external.js",()=>require("next/dist/shared/lib/no-fallback-error.external.js"))},14747,(a,b,c)=>{b.exports=a.x("path",()=>require("path"))}];

//# sourceMappingURL=%5Broot-of-the-server%5D__0jjb0jf596bhe._.js.map