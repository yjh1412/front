// set-env.js
import fs from 'fs';
import ip from 'ip';
import dotenv from 'dotenv';

// 加载现有的 .env.development 文件
const envConfig = dotenv.parse(fs.readFileSync('.env.development', 'utf-8'));

// 获取本机IP地址
const localIP = ip.address();

// 设置 VITE_API_URL 环境变量
envConfig.VITE_API_URL = `http://${localIP}:3000`;

// 将更新后的环境变量写回 .env.development 文件
const envContent = Object.keys(envConfig).map(key => `${key}=${envConfig[key]}`).join('\n');
fs.writeFileSync('.env.development', envContent);

console.log(`VITE_API_URL has been set to ${envConfig.VITE_API_URL}`);
