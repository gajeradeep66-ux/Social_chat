import { create } from "zustand";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { useAuthStore } from "./useAuthStore";

let messagePollInterval = null;

export const useChatStore = create((set, get) => ({
    allContacts: [],
    chats: [],
    messages: [],
    activeTab: "chats",
    selectedUser: null,
    isUsersLoading: false,
    isMessagesLoading: false,
    isSoundEnabled: JSON.parse(localStorage.getItem("isSoundEnabled")) === true,

    toggleSound: () => {
        localStorage.setItem("isSoundEnabled", !get().isSoundEnabled);
        set({ isSoundEnabled: !get().isSoundEnabled });
    },

    setActiveTab: (tab) => set({ activeTab: tab }),
    setSelectedUser: (selectedUser) => set({ selectedUser }),

    getAllContacts: async () => {
        if (!useAuthStore.getState().authUser) return;
        set({ isUsersLoading: true });
        try {
            const res = await axiosInstance.get("/messages/contacts");
            set({ allContacts: Array.isArray(res.data) ? res.data : [] });
        } catch (error) {
            console.log("Error loading contacts:", error);
            set({ allContacts: [] });
        } finally {
            set({ isUsersLoading: false });
        }
    },
    getMyChatPartners: async () => {
        if (!useAuthStore.getState().authUser) return;
        set({ isUsersLoading: true });
        try {
            const res = await axiosInstance.get("/messages/chats");
            set({ chats: Array.isArray(res.data) ? res.data : [] });
        } catch (error) {
            console.log("Error loading chat partners:", error);
            set({ chats: [] });
        } finally {
            set({ isUsersLoading: false });
        }
    },

    getMessagesByUserId: async (userId) => {
        set({ isMessagesLoading: true });
        try {
            const res = await axiosInstance.get(`/messages/${userId}`);
            set({ messages: res.data });
        } catch (error) {
            toast.error(error.response?.data?.message || "Something went wrong");
        } finally {
            set({ isMessagesLoading: false });
        }
    },

    sendMessage: async (messageData) => {
        const { selectedUser, messages } = get();
        const { authUser } = useAuthStore.getState();

        if (!selectedUser?._id || !authUser?._id) return;

        const tempId = `temp-${Date.now()}`;

        const optimisticMessage = {
            _id: tempId,
            senderId: authUser._id,
            receiverId: selectedUser._id,
            text: messageData.text,
            image: messageData.image,
            video: messageData.video,
            audio: messageData.audio,
            createdAt: new Date().toISOString(),
            isOptimistic: true,
        };

        set({ messages: [...messages, optimisticMessage] });

        try {
            const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
            const updatedMessages = get().messages.filter((m) => m._id !== tempId);
            set({ messages: [...updatedMessages, res.data] });
            get().getMyChatPartners();
        } catch (error) {
            const rolledBackMessages = get().messages.filter((m) => m._id !== tempId);
            set({ messages: rolledBackMessages });
            toast.error(error.response?.data?.message || "Something went wrong");
        }
    },

    deleteMessage: async (messageId) => {
        try {
            await axiosInstance.delete(`/messages/${messageId}`);
            set({ messages: get().messages.filter((m) => m._id !== messageId) });
            toast.success("Message deleted");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to delete message");
        }
    },

    subscribeToMessages: () => {
        const { selectedUser, isSoundEnabled } = get();
        if (!selectedUser) return;

        const socket = useAuthStore.getState().socket;
        if (!socket) {
            if (messagePollInterval) {
                clearInterval(messagePollInterval);
            }
            messagePollInterval = setInterval(async () => {
                const currentSelected = get().selectedUser;
                if (!currentSelected?._id || document.visibilityState !== 'visible') return;
                try {
                    const res = await axiosInstance.get(`/messages/${currentSelected._id}`);
                    if (Array.isArray(res.data)) {
                        const prev = get().messages;
                        const prevLastId = prev[prev.length - 1]?._id;
                        const nextLastId = res.data[res.data.length - 1]?._id;
                        if (prev.length !== res.data.length || prevLastId !== nextLastId) {
                            set({ messages: res.data });
                        }
                    }
                } catch {
                    // Ignore transient polling errors
                }
            }, 3500);
            return;
        }

        socket.off("newMessage");
        socket.on("newMessage", (newMessage) => {
            const isMessageFromSelectedUser = newMessage.senderId === selectedUser._id;
            if (!isMessageFromSelectedUser) return;

            const currentMessages = get().messages;
            set({ messages: [...currentMessages, newMessage] });

            if (isSoundEnabled) {
                const notificationSound = new Audio("/sounds/notification.mp3");
                notificationSound.currentTime = 0;
                notificationSound.play().catch((e) => console.log("Audio play failed:", e));
            }
        });

        socket.off("messageDeleted");
        socket.on("messageDeleted", (deletedMessageId) => {
            set({ messages: get().messages.filter((m) => m._id !== deletedMessageId) });
        });
    },

    unsubscribeFromMessages: () => {
        if (messagePollInterval) {
            clearInterval(messagePollInterval);
            messagePollInterval = null;
        }
        const socket = useAuthStore.getState().socket;
        if (socket) {
            socket.off("newMessage");
            socket.off("messageDeleted");
        }
    }
}));