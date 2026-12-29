let io;

export const setIO = (ioInstance) => {
  io = ioInstance;
};

export const getIO = () => {
    if (!io) {
        throw new Error('Socket.io has not been initialized');
    }

    return io;
};