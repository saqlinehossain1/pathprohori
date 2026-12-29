import { useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';

/** While the person is marked unsafe, follows changes made on another device or by the server. */
export const useSafetyStatusSync = () => {
  const { user, setUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const isUnsafe = user?.safetyStatus === 'UNSAFE';

  useEffect(() => {
    if (!socket || !isUnsafe) return undefined;
    const update = (data) => {
      if (!data.safetyStatus || (data.userId && String(data.userId) !== String(user._id))) return;
      setUser((prev) => ({ ...prev, safetyStatus: data.safetyStatus }));
    };
    socket.on('HAZARD_PROXIMITY_DETECTED', update);
    socket.on('USER_SAFETY_STATUS_CHANGED', update);
    return () => {
      socket.off('HAZARD_PROXIMITY_DETECTED', update);
      socket.off('USER_SAFETY_STATUS_CHANGED', update);
    };
  }, [socket, isUnsafe, user?._id, setUser]);
};

export default useSafetyStatusSync;
