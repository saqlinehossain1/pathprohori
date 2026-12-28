import API from '../api/axiosConfig';

export const triggerEmergency = async (latitude, longitude, locationAt) => {
    const response = await API.post('/emergency/trigger', {
        latitude,
        longitude,
        locationAt,
    }, { timeout: 30000 });

    return response.data;
};

export const resolveEmergency = async (emergencyId, pin) => {
    const response = await API.put('/emergency/resolve', {
        emergencyId,
        pin,
    });

    return response.data;
};