const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// 🔥 托管前端静态页面（上码必须加这行）
app.use(express.static(path.join(__dirname)));

// DeepSeek 配置（安全，仅后端可见）
const deepseekConfig = {
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    apiKey: '你的API Key',
    model: 'deepseek-chat'
};

function normalizeDeepseekUrl(url) {
    if (!url) return '';
    let trimmed = url.trim();
    if (trimmed.endsWith('/')) trimmed = trimmed.slice(0, -1);
    const hasPath = /\/v\d+\//.test(trimmed) || trimmed.includes('/chat/completions');
    if (!hasPath) {
        return `${trimmed}/v1/chat/completions`;
    }
    return trimmed;
}

// AI 接口
app.post('/api/player-comment', async (req, res) => {
    try {
        const { abilityData } = req.body;
        const parts = Object.entries(abilityData).map(([k, v]) => `${k} ${v}`).join('，');
        const prompt = `你是一名专业的足球球探，需要对一名青年球员进行评估。根据以下能力值（各项能力满分20）生成80字左右的中文简评：\n${parts}\n要求：1.球星模板 2.优缺点 3.鼓励`;

        const endpoint = normalizeDeepseekUrl(deepseekConfig.apiUrl);
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${deepseekConfig.apiKey}`
            },
            body: JSON.stringify({
                model: deepseekConfig.model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: 300,
                temperature: 0.8
            })
        });

        const data = await response.json();
        const commentary = data?.choices?.[0]?.message?.content?.trim() || null;
        res.json({ commentary });
    } catch (error) {
        res.status(500).json({ error: 'AI生成失败' });
    }
});

// 🔥 上码核心：使用环境变量端口，不要写死3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`服务已启动`);
});