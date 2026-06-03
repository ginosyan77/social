import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, IUser } from "../../types";
import { Image } from "../../lib/helpers/image";
import { MessageCircle, Send, Check, CheckCheck, ArrowLeft } from "lucide-react";

interface IMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string;
  read: number;
  createdAt: number;
  sender?: IUser;
  receiver?: IUser;
}

interface IConversation {
  user: IUser;
  lastMessage?: IMessage;
  unreadCount: number;
}

export const Messages = () => {
  const [conversations, setConversations] = useState<IConversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<IConversation | null>(null);
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const myId = Number(localStorage.getItem("myId") || "0");

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.user.id);
      markAsRead(selectedConversation.user.id);
    }
  }, [selectedConversation]);

  const fetchConversations = () => {
    setLoading(true);
    Axios.get<IResponse<IConversation[]>>("/messages/conversations")
      .then((res) => {
        setConversations(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching conversations:", err);
        setLoading(false);
      });
  };

  const fetchMessages = (otherUserId: number) => {
    Axios.get<IResponse<IMessage[]>>(`/messages/conversation/${otherUserId}`)
      .then((res) => {
        setMessages(res.data.payload || []);
      })
      .catch((err) => {
        console.error("Error fetching messages:", err);
      });
  };

  const markAsRead = (otherUserId: number) => {
    Axios.patch(`/messages/read/${otherUserId}`)
      .then(() => {
        fetchConversations();
      })
      .catch((err) => console.error("Error marking as read:", err));
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;

    Axios.post("/messages", {
      receiverId: selectedConversation.user.id,
      content: newMessage,
    })
      .then(() => {
        setNewMessage("");
        fetchMessages(selectedConversation.user.id);
        fetchConversations();
      })
      .catch((err) => {
        console.error("Error sending message:", err);
        alert("Failed to send message");
      });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex relative overflow-hidden lg:ml-64">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Conversations List */}
      <div className="w-full md:w-96 border-r border-gray-700/50 bg-gray-800/50 backdrop-blur-xl z-10 relative flex flex-col">
        <div className="p-4 border-b border-gray-700/50">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl">
              <MessageCircle className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-2xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Messages
            </h1>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-8 text-center">
              <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">No conversations yet</p>
            </div>
          ) : (
            conversations.map((conversation) => (
              <div
                key={conversation.user.id}
                onClick={() => setSelectedConversation(conversation)}
                className={`p-4 border-b border-gray-700/30 cursor-pointer hover:bg-gray-700/30 transition-colors ${
                  selectedConversation?.user.id === conversation.user.id
                    ? "bg-gray-700/50 border-l-4 border-l-purple-500"
                    : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <Image
                    src={conversation.user.picture}
                    className="w-12 h-12 rounded-full object-cover border-2 border-purple-500/50"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-white font-semibold truncate">
                        {conversation.user.name} {conversation.user.surname}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <span className="bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                    {conversation.lastMessage && (
                      <p className="text-gray-400 text-sm truncate">
                        {conversation.lastMessage.content}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col z-10 relative">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-700/50 bg-gray-800/50 backdrop-blur-xl flex items-center gap-3">
              <button
                onClick={() => setSelectedConversation(null)}
                className="md:hidden p-2 rounded-lg hover:bg-gray-700/50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-300" />
              </button>
              <Image
                src={selectedConversation.user.picture}
                className="w-10 h-10 rounded-full object-cover border-2 border-purple-500/50"
              />
              <div>
                <p className="text-white font-semibold">
                  {selectedConversation.user.name} {selectedConversation.user.surname}
                </p>
                <p className="text-gray-400 text-xs">Online</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-400">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMyMessage = message.senderId === myId;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isMyMessage ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-xs md:max-w-md px-4 py-2 rounded-2xl ${
                          isMyMessage
                            ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                            : "bg-gray-800 text-white border border-gray-700/50"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <span className="text-xs opacity-70">
                            {new Date(message.createdAt * 1000).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {isMyMessage && (
                            message.read === 1 ? (
                              <CheckCheck className="w-3 h-3 opacity-70" />
                            ) : (
                              <Check className="w-3 h-3 opacity-70" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-700/50 bg-gray-800/50 backdrop-blur-xl">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-3 rounded-xl bg-gray-700/80 border border-gray-600/50 text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-purple-500/50 transition-all duration-300"
                />
                <button
                  onClick={sendMessage}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="w-24 h-24 text-gray-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-300 mb-2">Select a conversation</h2>
              <p className="text-gray-400">Choose a conversation from the list to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

