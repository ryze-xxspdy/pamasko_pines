Run it: double-click index.html. Everything is saved in that browser only.
Share with friends: run  node server.js  and open http://localhost:8000 (host it online for friends elsewhere).
Developer mode: admin.html, password 0987. When using the server, set ADMIN_PASS to change it.
Supabase: run supabase.sql in the SQL Editor, then paste your URL and anon key into config.js.
Edit src/ then:  npm install && npm run build

Netlify (drag and drop): upload the dist folder at app.netlify.com/drop. Share links are https://YOURSITE.netlify.app/a/CODE
Netlify (from Git): netlify.toml already sets the build command and publish folder.
Supabase is required online. Developer Instagram: set PP_DEVELOPER_INSTAGRAM in config.js (and dist/config.js).

Vercel: import this folder, add SUPABASE_URL and SUPABASE_KEY under Environment Variables, then deploy.
