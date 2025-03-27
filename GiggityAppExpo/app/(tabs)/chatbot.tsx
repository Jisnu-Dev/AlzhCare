import { StyleSheet, TextInput, FlatList, KeyboardAvoidingView, Platform, Pressable, View, Image } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useState, useEffect, useRef } from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
};

export default function ChatBotScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const API_KEY = 'AIzaSyDomf7gcJ5OFYVNzl2nRRfmbDe6exqqcps';
  
  useEffect(() => {
    loadMessages();
  }, []);

  useEffect(() => {
    saveMessages();
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const loadMessages = async () => {
    try {
      const storedMessages = await AsyncStorage.getItem('chatMessages');
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const saveMessages = async () => {
    try {
      await AsyncStorage.setItem('chatMessages', JSON.stringify(messages));
    } catch (error) {
      console.error('Failed to save messages:', error);
    }
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const sendMessage = async () => {
    if (inputText.trim() === '') return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      sender: 'user',
      timestamp: Date.now(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: inputText,
                  },
                ],
              },
            ],
          }),
        }
      );
      
      const data = await response.json();
      
      let botReply = 'Sorry, I couldn\'t process that.';
      if (data.candidates && data.candidates[0]?.content?.parts && data.candidates[0].content.parts[0]?.text) {
        botReply = data.candidates[0].content.parts[0].text;
      }
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botReply,
        sender: 'bot',
        timestamp: Date.now(),
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error communicating with Gemini:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, there was an error connecting to the AI service.',
        sender: 'bot',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = async () => {
    setMessages([]);
    try {
      await AsyncStorage.removeItem('chatMessages');
    } catch (error) {
      console.error('Failed to clear messages:', error);
    }
  };

  const renderMessage = ({ item, index }: { item: Message, index: number }) => {
    const isFirstMessageFromSender = index === 0 || messages[index - 1].sender !== item.sender;
    const isLastMessageFromSender = index === messages.length - 1 || messages[index + 1].sender !== item.sender;
    
    return (
      <View style={styles.messageRow}>
        {item.sender === 'bot' && isLastMessageFromSender && (
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#6E48AA', '#9D50BB']}
              style={styles.avatar}
            >
              <MaterialCommunityIcons name="robot" size={18} color="#FFF" />
            </LinearGradient>
          </View>
        )}
        
        {item.sender === 'bot' && !isLastMessageFromSender && <View style={styles.avatarSpacer} />}
        
        <View style={[
          styles.messageWrapper,
          item.sender === 'user' ? styles.userMessageWrapper : styles.botMessageWrapper,
          isFirstMessageFromSender && (item.sender === 'user' ? styles.userFirstMessage : styles.botFirstMessage),
          isLastMessageFromSender && (item.sender === 'user' ? styles.userLastMessage : styles.botLastMessage),
        ]}>
          {item.sender === 'user' ? (
            <LinearGradient
              colors={['#0072FF', '#00C6FF']}
              style={[
                styles.messageContainer, 
                styles.userMessage,
                isFirstMessageFromSender && (item.sender === 'user' ? styles.userFirstMessage : styles.botFirstMessage),
                isLastMessageFromSender && (item.sender === 'user' ? styles.userLastMessage : styles.botLastMessage),
              ]}
            >
              <ThemedText style={styles.userMessageText}>{item.text}</ThemedText>
            </LinearGradient>
          ) : (
            <View style={[
              styles.messageContainer, 
              styles.botMessage,
              isFirstMessageFromSender && styles.botFirstMessage,
              isLastMessageFromSender && styles.botLastMessage,
            ]}>
              <ThemedText style={styles.botMessageText}>{item.text}</ThemedText>
            </View>
          )}
          <ThemedText style={[
            styles.timestamp, 
            item.sender === 'user' ? styles.userTimestamp : styles.botTimestamp
          ]}>
            {formatTime(item.timestamp)}
          </ThemedText>
        </View>
        
        {item.sender === 'user' && isLastMessageFromSender && (
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#FF512F', '#F09819']}
              style={styles.avatar}
            >
              <Ionicons name="person" size={18} color="#FFF" />
            </LinearGradient>
          </View>
        )}
        
        {item.sender === 'user' && !isLastMessageFromSender && <View style={styles.avatarSpacer} />}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
      keyboardVerticalOffset={100}
    >
      <LinearGradient
        colors={['#4F80E1', '#5e9cea']}
        style={styles.header}
      >
        <ThemedText type="title" style={styles.title}>Gemini Chat</ThemedText>
        <Pressable onPress={clearChat} style={styles.clearButton}>
          <Ionicons name="trash-outline" size={20} color="#FFF" />
        </Pressable>
      </LinearGradient>
      
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesListContent}
      />
      
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            multiline
          />
        </View>
        <Pressable 
          onPress={sendMessage} 
          disabled={isLoading || inputText.trim() === ''}
          style={({ pressed }) => [
            styles.sendButton, 
            (isLoading || inputText.trim() === '') && styles.disabledButton,
            pressed && styles.sendButtonPressed
          ]}
        >
          {isLoading ? (
            <ThemedText style={styles.loadingText}>...</ThemedText>
          ) : (
            <Ionicons name="send" size={24} color="white" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  clearButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesList: {
    flex: 1,
  },
  messagesListContent: {
    padding: 16,
    paddingTop: 24,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 2,
    alignItems: 'flex-end',
  },
  messageWrapper: {
    maxWidth: '70%',
    marginBottom: 4,
  },
  userMessageWrapper: {
    alignSelf: 'flex-end',
    marginLeft: 'auto',
    marginRight: 8,
  },
  botMessageWrapper: {
    alignSelf: 'flex-start',
    marginRight: 'auto',
    marginLeft: 8,
  },
  messageContainer: {
    padding: 12,
    borderRadius: 20,
  },
  userMessage: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  botMessage: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  userFirstMessage: {
    borderTopRightRadius: 20,
  },
  userLastMessage: {
    borderBottomRightRadius: 4,
  },
  botFirstMessage: {
    borderTopLeftRadius: 20,
  },
  botLastMessage: {
    borderBottomLeftRadius: 4,
  },
  userMessageText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  botMessageText: {
    color: '#000000',
    fontSize: 16,
  },
  timestamp: {
    fontSize: 10,
    marginTop: 2,
  },
  userTimestamp: {
    alignSelf: 'flex-end',
    marginRight: 8,
    color: '#7D7D7D',
  },
  botTimestamp: {
    alignSelf: 'flex-start',
    marginLeft: 8,
    color: '#7D7D7D',
  },
  avatarContainer: {
    width: 36,
    height: 36,
    marginBottom: 15,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSpacer: {
    width: 36,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  inputWrapper: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  input: {
    flex: 1,
    padding: 12,
    maxHeight: 100,
    color: '#000',
    fontSize: 16,
  },
  sendButton: {
    marginLeft: 12,
    backgroundColor: '#4F80E1',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  sendButtonPressed: {
    backgroundColor: '#3D6BC1',
  },
  disabledButton: {
    backgroundColor: '#CCCCCC',
  },
  loadingText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
}); 