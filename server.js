
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = Number(process.env.PORT || 3000);
const HOST = '127.0.0.1';

app.use(express.static(path.join(__dirname)));

app.get('/api/status', (req, res) => {
    res.json({
        service: 'BlueChat',
        status: 'running'
    });
});

const waiting = new Set();
const partners = new Map();
const blocked = new Map();

function endChat(socket) {
    waiting.delete(socket.id);

    const partnerId = partners.get(socket.id);
    partners.delete(socket.id);

    if (!partnerId) return;

    partners.delete(partnerId);

    const partner = io.sockets.sockets.get(partnerId);

    if (partner) {
        partner.emit(
            'chat:ended',
            '상대방과의 연결이 종료되었습니다.'
        );
    }
}

function findPartner(socket) {
    endChat(socket);

    const myBlocked = blocked.get(socket.id) || new Set();

    const candidates = [...waiting].filter(id => {
        const other = io.sockets.sockets.get(id);
        if (!other || partners.has(id)) return false;

        const otherBlocked = blocked.get(id) || new Set();

        return !myBlocked.has(id) &&
               !otherBlocked.has(socket.id);
    });

    if (candidates.length === 0) {
        waiting.add(socket.id);
        socket.emit('match:waiting');
        return;
    }

    const index = Math.floor(
        Math.random() * candidates.length
    );

    const partnerId = candidates[index];
    const partner = io.sockets.sockets.get(partnerId);

    waiting.delete(partnerId);

    partners.set(socket.id, partnerId);
    partners.set(partnerId, socket.id);

    socket.emit('match:found');
    partner.emit('match:found');
}

io.on('connection', socket => {
    console.log('사용자 연결:', socket.id);

    blocked.set(socket.id, new Set());

    let lastMessageAt = 0;

    socket.on('match:find', () => {
        findPartner(socket);
    });

    socket.on('chat:message', text => {
        const partnerId = partners.get(socket.id);
        if (!partnerId) return;
        if (typeof text !== 'string') return;

        const message = text.trim();
        if (!message || message.length > 500) return;

        const now = Date.now();

        if (now - lastMessageAt < 500) {
            socket.emit(
                'chat:error',
                '메시지를 너무 빠르게 보내고 있습니다.'
            );
            return;
        }

        lastMessageAt = now;

        const partner = io.sockets.sockets.get(partnerId);

        if (!partner ||
            partners.get(partnerId) !== socket.id) {
            return;
        }

        partner.emit('chat:message', message);
        socket.emit('chat:sent', message);
    });

    socket.on('chat:leave', () => {
        endChat(socket);
        socket.emit('chat:ended', '연결이 종료되었습니다.');
    });

    socket.on('chat:block', () => {
        const partnerId = partners.get(socket.id);

        if (!partnerId) {
            socket.emit(
                'chat:error',
                '차단할 상대가 없습니다.'
            );
            return;
        }

        blocked.get(socket.id)?.add(partnerId);

        endChat(socket);
        socket.emit('chat:blocked');
    });

    socket.on('disconnect', () => {
        endChat(socket);
        blocked.delete(socket.id);

        console.log('사용자 종료:', socket.id);
    });
});

server.listen(PORT, HOST, () => {
    console.log(
        `BlueChat 서버 실행: http://${HOST}:${PORT}`
    );
});

