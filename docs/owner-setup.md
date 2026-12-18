# Owner setup (Roman Urdu)

Ye kaam sirf owner kar sakta hai, kyun ke in mein payment, OTP ya zaati maloomat lagti hai. Har step ke baad builder (Claude) baqi setup kar sakta hai.

1. **Domain:** brand naam final karein aur domain khareedein (.com Cloudflare Registrar se, ya .pk PKNIC/reseller se).
2. **GitHub:** muft account banayein aur ek private repo `globalpath` banayein. Builder code wahan upload karega.
3. **Cloudflare Pages:** Cloudflare account banayein → Workers & Pages → Create → Pages → GitHub repo connect karein. Build command `npm run build`, output folder `dist`. Environment variable `SITE` mein apna domain likhein, jaise `https://globalpath.pk`.
4. **Domain jodna:** Pages project → Custom domains → apna domain. SSL khud lag jata hai.
5. **Edit panel (`/admin`):** `public/admin/config.yml` mein `OWNER` ki jagah apna GitHub username likhein. GitHub sign-in ke liye Sveltia CMS ka GitHub OAuth app aur Cloudflare Worker (sveltia-cms-auth) chahiye; builder ye set kar dega, aap sirf GitHub par "Authorize" dabayenge.
6. **Google Search Console:** domain add karein (DNS record Cloudflare mein). Sitemap: `/sitemap-index.xml`.
7. **Google Analytics 4:** property banayein; Measurement ID (G-...) Cloudflare Pages ke environment variable `PUBLIC_GA4_ID` mein daalein.
8. **Cloudflare Web Analytics (ikhtiyari):** token `PUBLIC_CF_BEACON` mein.
9. **AdSense:** taqreeban 40 mukammal pages live hone ke baad apply karein. Approval ke baad `PUBLIC_ADSENSE_CLIENT` (ca-pub-...), `PUBLIC_ADSENSE_SLOT_RESULT` aur `PUBLIC_ADSENSE_SLOT_INARTICLE` daalein, aur `public/ads.txt` mein apni line. AdSense → Privacy & messaging mein Europe/UK ke liye consent message on karein.
   - Ads ki jagahen pehle se bani hain: home, har mulk ka page, har visa guide (2), Pakistan guides, updates, Kharcha Planner, Compare, Interview practice aur Visa checker. Search, offline, privacy, contact aur checklist par ads nahi.
   - Sirf `PUBLIC_ADSENSE_CLIENT` daalne se AdSense dashboard mein **Auto ads** on kiye ja sakte hain; upar wali jagahon par ads ke liye dono slot IDs bhi daalein.
   - `PUBLIC_ADS_PREVIEW=1` sirf dikhane ke liye hai (har jagah "Ad space" ka dabba); asli site par ise na lagayein.

Har hafte: `npm run check:stale` purane facts dikhata hai; unhein edit panel se dobara check karein.

## App (abhi se mojood)

Website khud app hai. Android par Chrome mein site kholne par header mein "Install app" ka button aata hai; iPhone par Safari mein wahi button "Share → Add to Home Screen" ka tareeqa dikhata hai. Jo guides ek dafa khul jayen woh internet ke baghair bhi khulti hain. Is ke liye koi alag kaam nahi karna.

## App Play Store par (baad mein)

Ye tab hoga jab website apne domain par live ho chuki ho.

1. **Play developer account:** play.google.com/console par $25 ek dafa de kar account banayein. Personal account par har nayi app ke liye 12 testers ko 14 din lagatar test karna hota hai; company account ke liye D-U-N-S number chahiye.
2. **12 testers:** dost ya rishtedar jin ke paas Android phone ho; un ki Gmail ID list bana lein.
3. **Builder ka kaam:** isi app ka Android package (Trusted Web Activity) banana, `/.well-known/assetlinks.json` lagana, store listing ka text aur screenshots tayyar karna.
4. **Ads:** Play app ke andar ads ka tareeqa (AdSense ka manzoor shuda raasta ya AdMob) us waqt Google ki policy dekh kar tay hoga.
