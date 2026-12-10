# Asokini ওয়েবসাইট — কাজের অগ্রগতি রিপোর্ট

**রিপোর্টের তারিখ:** ৩ ডিসেম্বর ২০২৬  
**পর্যালোচনার ভিত্তি:** বর্তমান frontend source code; লাইভ backend বা production site পরীক্ষা করা হয়নি।

## ১. প্রকল্পের সারসংক্ষেপ

Asokini একটি বাংলা ভাষার অনলাইন স্টোরফ্রন্ট ও অ্যাডমিন প্যানেল। Frontend-এ Next.js 16, React 19 এবং Tailwind CSS ব্যবহার করা হয়েছে। পণ্য, অর্ডার ও সাইট সেটিংসের তথ্য API-এর মাধ্যমে আনার ব্যবস্থা আছে।

## ২. ক্রেতাদের জন্য তৈরি ফিচার

- হোমপেজে ব্যানার, ক্যাটাগরি ও পণ্যের সেকশন।
- পণ্য তালিকা, সার্চ, ক্যাটাগরি/স্টক/দামভিত্তিক ফিল্টার এবং sorting।
- পণ্যের বিস্তারিত, ছবি, ভ্যারিয়েন্ট, দাম/ছাড় ও স্টক-সংক্রান্ত তথ্য।
- শপিং কার্টে পণ্য যোগ, পরিমাণ পরিবর্তন ও পণ্য সরানোর সুবিধা।
- ক্যাশ অন ডেলিভারি (COD) checkout; নাম, ফোন, ঠিকানা ও জেলা যাচাই।
- অর্ডার সফল হওয়ার পেজ এবং অর্ডার নম্বর/ফোন দিয়ে অর্ডার ট্র্যাকিং।
- গ্রাহকের ব্রাউজারে সাম্প্রতিক অর্ডারের ইতিহাস সংরক্ষণ।
- পণ্যের জন্য আলাদা landing page এবং সাজানো content section—যেমন Hero, video, features, review, FAQ, offer, comparison ও user manual।

## ৩. অ্যাডমিন প্যানেল

- অ্যাডমিন লগইন ও লগআউট।
- ড্যাশবোর্ডে অর্ডার, আয়, স্টক এবং বিক্রির সারাংশ।
- অর্ডার খোঁজা ও status অনুযায়ী দেখা; অর্ডারের status পরিবর্তন এবং courier/tracking তথ্য যোগ।
- পণ্য তৈরি/সম্পাদনা, ছবি, দাম, stock, variant ও landing content পরিচালনা।
- ক্যাটাগরি, banner এবং custom page পরিচালনা।
- সাইটের নাম/লোগো, যোগাযোগ, delivery charge, popup এবং Meta Pixel-এর settings।
- অর্ডারের invoice preview ও print।
- রিপোর্টে date range নির্বাচন, অর্ডার/বিক্রি/স্ট্যাটাস/শীর্ষ পণ্যের analytics।
- CSV export এবং browser print dialog দিয়ে PDF হিসেবে Save করার রিপোর্ট export।

## ৪. সদ্য সম্পন্ন রিপোর্ট পরিবর্তন

CSV ডাউনলোডের সময় download link ও object URL-এর lifecycle উন্নত করা হয়েছে। রিপোর্টে PDF export যোগ হয়েছে; PDF বোতাম চাপলে printable report খুলবে এবং browser-এর print dialog থেকে **Save as PDF** নির্বাচন করতে হবে। রিপোর্টে নির্বাচিত সময়ের order list, summary, status এবং প্রযোজ্য ক্ষেত্রে top products থাকে।

## ৫. যাচাইয়ের ফল

- `npx eslint src/components/admin/ReportsAnalytics.jsx` — সফল।
- `npm run build` — সফল।

এগুলো code-level যাচাই; বাস্তব order তৈরি, backend connectivity, payment/fulfillment, production deployment বা live data দিয়ে end-to-end পরীক্ষা নয়।

## ৬. এখনো নিশ্চিত করা প্রয়োজন

- API/backend ও database চালু আছে কি না এবং production API URL সঠিকভাবে configure করা হয়েছে কি না।
- বাস্তব admin account দিয়ে login, product/order CRUD, stock update এবং order tracking পরীক্ষা।
- production-এ image upload এবং প্রয়োজনীয় third-party integration পরীক্ষা।
- বর্তমানে checkout flow-তে COD দেখা যায়; online payment gateway-এর বাস্তব integration এই frontend পর্যালোচনায় নিশ্চিত হয়নি।
- production deployment, domain/SSL, backup ও monitoring পরীক্ষা।

## উপসংহার

প্রধান storefront, product discovery, COD order flow এবং admin management/reporting-এর frontend প্রস্তুত আছে। ওয়েবসাইটকে production-ready বলতে backend, live configuration এবং বাস্তব ব্যবহারকারীর flow দিয়ে end-to-end যাচাই সম্পন্ন করা বাকি।
