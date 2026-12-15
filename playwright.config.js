const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'./qa',timeout:20000,expect:{timeout:10000},use:{browserName:'chromium',headless:true},webServer:{command:'node qa/server.js',url:'http://127.0.0.1:8765',reuseExistingServer:false,timeout:10000}});
