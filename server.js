const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Broadcast when a user connects
    socket.broadcast.emit('message', {
        type: 'system',
        text: 'A user joined the chat'
    });

    socket.on('chat message', (msg) => {
        io.emit('message', {
            type: 'user',
            user: msg.user,
            text: msg.text,
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
        });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        socket.broadcast.emit('message', {
            type: 'system',
            text: 'A user left the chat'
        });
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
