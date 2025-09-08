import { StyleSheet, TextInput, FlatList, KeyboardAvoidingView, Platform, Pressable, View, ScrollView, Animated, Modal, Dimensions, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isLargeScreen = screenWidth > 414;

type Message = {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: number;
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
};

// New type for the global memory context
type MemoryContext = {
  userName?: string;
  userInterests?: string[];
  importantDates?: { description: string; date: string }[];
  preferences?: { [key: string]: any };
  facts?: { [key: string]: any };
  lastUpdated: number;
};

export default function ChatBotScreen() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showChatList, setShowChatList] = useState(false);
  const insets = useSafeAreaInsets();
  // Global memory context for the chatbot
  const [memoryContext, setMemoryContext] = useState<MemoryContext>({
    lastUpdated: Date.now()
  });
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const drawerAnimation = useRef(new Animated.Value(0)).current;
  const arrowAnimation = useRef(new Animated.Value(0)).current;
  const API_KEY = 'AIzaSyDomf7gcJ5OFYVNzl2nRRfmbDe6exqqcps';
  
  // Get the active chat
  const activeChat = chats.find(chat => chat.id === activeChatId) || null;
  
  useEffect(() => {
    loadChats();
    loadMemoryContext(); // Load the memory context when component mounts
  }, []);

  useEffect(() => {
    saveChats();
    if (activeChat && activeChat.messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [chats]);

  // Save memory context whenever it changes (with debounce)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      saveMemoryContext();
    }, 500); // Debounce for 500ms to avoid excessive saves

    return () => clearTimeout(timeoutId);
  }, [memoryContext]);

  useEffect(() => {
    // Animate the drawer when showChatList changes
    Animated.timing(drawerAnimation, {
      toValue: showChatList ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [showChatList]);

  useEffect(() => {
    // Start the arrow animation when there's no active chat
    if (!activeChat) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(arrowAnimation, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(arrowAnimation, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          })
        ])
      ).start();
    } else {
      // Stop the animation when a chat is active
      arrowAnimation.setValue(0);
    }
  }, [activeChat]);

  // Handle keyboard events for better UX
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      // Auto-scroll to bottom when keyboard shows
      if (activeChat && activeChat.messages.length > 0) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    });

    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      // Optional: handle keyboard hide if needed
    });

    return () => {
      keyboardDidShowListener?.remove();
      keyboardDidHideListener?.remove();
    };
  }, [activeChat]);

  // Debug memory context when modal opens
  useEffect(() => {
    if (showMemoryModal) {
      console.log('Current memory context in modal:', JSON.stringify(memoryContext));
    }
  }, [showMemoryModal, memoryContext]);

  const loadChats = async () => {
    try {
      const storedChats = await AsyncStorage.getItem('chats');
      if (storedChats) {
        const parsedChats = JSON.parse(storedChats);
        setChats(parsedChats);
        
        // Set the active chat to the most recent one
        if (parsedChats.length > 0) {
          setActiveChatId(parsedChats[0].id);
        } else {
          // Create a default chat if stored chats array is empty
          createNewChat();
        }
      } else {
        // Create a default chat if none exists
        createNewChat();
      }
    } catch (error) {
      console.error('Failed to load chats:', error);
      createNewChat();
    }
  };

  const saveChats = async () => {
    try {
      await AsyncStorage.setItem('chats', JSON.stringify(chats));
    } catch (error) {
      console.error('Failed to save chats:', error);
    }
  };

  const createNewChat = () => {
    const newId = Date.now().toString();
    const newChat = {
      id: newId,
      title: `Chat ${chats.length + 1}`,
      messages: [],
      createdAt: Date.now(),
    };
    
    // Using direct setState instead of callback to ensure immediate update
    setChats([newChat, ...chats]);
    setActiveChatId(newId);
    setShowChatList(false);
    
    // Return the new chat ID so it can be used immediately
    return newId;
  };

  const deleteChat = (chatId: string) => {
    setChats(prevChats => {
      const updatedChats = prevChats.filter(chat => chat.id !== chatId);
      
      // If the deleted chat was active, set a new active chat
      if (chatId === activeChatId && updatedChats.length > 0) {
        setActiveChatId(updatedChats[0].id);
      } else if (updatedChats.length === 0) {
        // If no chats remain, create a new one
        createNewChat();
      }
      
      return updatedChats;
    });
  };

  const clearCurrentChat = () => {
    if (!activeChatId) return;
    
    setChats(prevChats => 
      prevChats.map(chat => 
        chat.id === activeChatId 
          ? { ...chat, messages: [] } 
          : chat
      )
    );
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  const updateChatTitle = (chatId: string, message: string) => {
    if (!chatId || message.length < 10) return;
    
    // Use the first few words of the first message as the chat title
    const words = message.split(' ');
    const title = words.slice(0, 4).join(' ') + (words.length > 4 ? '...' : '');
    
    setChats(prevChats => 
      prevChats.map(chat => 
        chat.id === chatId && chat.title.startsWith('Chat ') 
          ? { ...chat, title } 
          : chat
      )
    );
  };

  // This function handles clicking the New Chat button in the empty state
  const handleStartNewChat = () => {
    const newId = Date.now().toString();
    const newChat = {
      id: newId,
      title: `Chat ${chats.length + 1}`,
      messages: [],
      createdAt: Date.now(),
    };
    
    // Use a function form for state updates to ensure we have the latest state
    setChats(prevChats => [newChat, ...prevChats]);
    setActiveChatId(newId);
    setShowChatList(false);
  };

  // This is a NEW instant chat creation function that doesn't rely on React state updates
  const forceChatCreation = () => {
    // Create a new chat with a unique ID
    const timestamp = Date.now();
    const newId = timestamp.toString();
    
    // Create a new chat object
    const newChat = {
      id: newId,
      title: `Chat ${chats.length + 1}`,
      messages: [],
      createdAt: timestamp,
    };
    
    // Directly manipulate the chats array (not relying on state updates)
    const newChats = [newChat, ...chats];
    setChats(newChats);
    setActiveChatId(newId);
    
    // Return both the chat ID and the updated chats array
    return { id: newId, updatedChats: newChats };
  };

  // Replace with a simpler function that doesn't rely on state updates
  const handleSendButtonPress = () => {
    if (inputText.trim() === '') return;
    
    // Store the input text and clear the input immediately
    const textToSend = inputText;
    setInputText('');
    setIsLoading(true);
    
    // Force chat creation or get active chat ID
    let currentId: string;
    let currentChats: Chat[];
    
    if (!activeChatId) {
      try {
        // Force create a new chat and get the updated values
        const { id, updatedChats } = forceChatCreation();
        currentId = id;
        currentChats = updatedChats;
        
        // Double-check that the chat exists in our updated chats array
        if (!currentChats.find(c => c.id === currentId)) {
          console.log('Creating fallback chat as newly created chat was not found');
          // Try one more approach - add it directly to the array
          const newChat: Chat = {
            id: currentId,
            title: `Chat ${chats.length + 1}`,
            messages: [],
            createdAt: Date.now()
          };
          currentChats = [newChat, ...currentChats];
        }
      } catch (error) {
        console.log('Using fallback chat creation method');
        // Create a fallback chat as a last resort
        currentId = Date.now().toString();
        const fallbackChat: Chat = {
          id: currentId,
          title: `Chat ${chats.length + 1}`,
          messages: [],
          createdAt: Date.now()
        };
        currentChats = [fallbackChat, ...chats];
        setChats(currentChats);
        setActiveChatId(currentId);
      }
    } else {
      currentId = activeChatId;
      currentChats = [...chats]; // Make a copy of the current chats
    }
    
    // Create a user message
    const userMsg: Message = {
      id: Date.now().toString(),
      text: textToSend,
      sender: 'user',
      timestamp: Date.now(),
    };
    
    // Find the chat in our copy and add the message directly
    let chatToUpdate = currentChats.find(c => c.id === currentId);
    
    if (chatToUpdate) {
      // Check if it's the first message to update the title
      if (chatToUpdate.messages.length === 0 && textToSend.length >= 10) {
        const words = textToSend.split(' ');
        chatToUpdate.title = words.slice(0, 4).join(' ') + (words.length > 4 ? '...' : '');
      }
      
      // Add the message
      chatToUpdate.messages = [...chatToUpdate.messages, userMsg];
      
      // Update the state with our modified copy
      setChats([...currentChats]);
      
      // Call the API
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              { 
                parts: [
                  { 
                    text: `
You are a friendly, conversational assistant named Giggity. Your goal is to be helpful, friendly, and to remember important details about the user.

CURRENT MEMORY CONTEXT (what I already know about the user):
${JSON.stringify(memoryContext, null, 2)}

CONVERSATION HISTORY:
${activeChat?.messages.map(msg => `${msg.sender === 'user' ? 'User' : 'Assistant'}: ${msg.text}`).join('\n') || ''}

USER INPUT:
${textToSend}

CRITICAL INSTRUCTIONS:
1. Respond naturally and helpfully to the user's message.
2. ALWAYS look for new personal information to remember: names, interests, preferences, important dates, facts about their life.
3. MANDATORY: You MUST return ONLY valid JSON with exactly these two fields:
   - "response": Your conversational response to the user
   - "memory_update": Object with NEW information to remember (use {} if nothing new)

MEMORY CATEGORIES TO TRACK:
- userName: Their name
- userInterests: Array of hobbies/interests 
- importantDates: Array of {description, date} objects
- preferences: Object of their preferences
- facts: Object of facts about them

VALID JSON EXAMPLES:
{
  "response": "Nice to meet you, John! I'll remember that you like hiking and cooking.",
  "memory_update": {
    "userName": "John",
    "userInterests": ["hiking", "cooking"]
  }
}

{
  "response": "That's great! I'll remember your birthday.",
  "memory_update": {
    "importantDates": [{"description": "Birthday", "date": "March 15th"}]
  }
}

{
  "response": "I understand your question about the weather.",
  "memory_update": {}
}
` 
                  }
                ]
              }
            ],
          }),
        }
      )
        .then(response => response.json())
        .then(data => {
          // Parse bot reply
          let botReply = 'Sorry, I couldn\'t process that.';
          let memoryUpdate = {};
          
          if (data.candidates && data.candidates[0]?.content?.parts && data.candidates[0].content.parts[0]?.text) {
            try {
              // Try to parse the JSON response
              const rawText = data.candidates[0].content.parts[0].text;
              console.log('API response raw text:', rawText.substring(0, 200) + '...');
              
              // Extract the JSON part from the text (in case model outputs extra text)
              const jsonMatch = rawText.match(/({[\s\S]*})/);
              
              if (jsonMatch) {
                console.log('JSON match found');
                try {
                  const parsedResponse = JSON.parse(jsonMatch[0]);
                  console.log('Successfully parsed JSON');
                  
                  if (parsedResponse.response) {
                    botReply = parsedResponse.response;
                    console.log('Bot reply set from response field');
                  }
                  
                  // Update memory context if any new information
                  if (parsedResponse.memory_update) {
                    console.log('Memory update found:', JSON.stringify(parsedResponse.memory_update));
                    if (Object.keys(parsedResponse.memory_update).length > 0) {
                      updateMemoryContext(parsedResponse.memory_update);
                      console.log('Memory context updated');
                    } else {
                      console.log('Memory update was empty object');
                    }
                  } else {
                    console.log('No memory_update field in parsed response');
                  }
                } catch (parseError) {
                  console.log('Error parsing JSON match:', parseError);
                  botReply = rawText;
                }
              } else {
                // If no JSON found, use the raw text as response
                console.log('No JSON match found in response');
                botReply = rawText;
              }
            } catch (error) {
              // If parsing fails, use the raw text
              botReply = data.candidates[0].content.parts[0].text;
              console.log('Failed to parse bot response as JSON:', error);
            }
          }
          
          // Create bot message
          const botMsg: Message = {
            id: Date.now().toString(),
            text: botReply, 
            sender: 'bot',
            timestamp: Date.now(),
          };
          
          // Get the current chats again using a fresh copy
          setChats(prevChats => {
            // Find the chat to update in the latest state
            const chatToAddBotMsg = prevChats.find(c => c.id === currentId);
            if (chatToAddBotMsg) {
              // Return a new array with the updated chat
              return prevChats.map(chat => 
                chat.id === currentId 
                  ? { ...chat, messages: [...chat.messages, botMsg] }
                  : chat
              );
            }
            // If chat doesn't exist anymore, just return current state
            return prevChats;
          });
        })
        .catch(error => {
          console.log('Handling API error gracefully');
          
          // Error message
          const errorMsg: Message = {
            id: Date.now().toString(),
            text: 'Sorry, there was an error connecting to the AI service.',
            sender: 'bot',
            timestamp: Date.now(),
          };
          
          // Add error message to chat using functional update pattern
          setChats(prevChats => {
            // Find the chat to update in the latest state
            const chatToAddErrorMsg = prevChats.find(c => c.id === currentId);
            if (chatToAddErrorMsg) {
              // Return a new array with the updated chat
              return prevChats.map(chat => 
                chat.id === currentId 
                  ? { ...chat, messages: [...chat.messages, errorMsg] }
                  : chat
              );
            }
            // If chat doesn't exist anymore, just return current state
            return prevChats;
          });
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      // Something went wrong - couldn't find the chat we just created or selected
      console.log('Creating fallback chat as no active chat was found');
      
      // Create a fallback chat and add the message to it
      const fallbackId = Date.now().toString();
      const fallbackChat: Chat = {
        id: fallbackId,
        title: textToSend.length >= 10 
          ? textToSend.split(' ').slice(0, 4).join(' ') + '...' 
          : `Chat ${chats.length + 1}`,
        messages: [userMsg],
        createdAt: Date.now()
      };
      
      // Update state with this emergency chat
      setChats([fallbackChat, ...chats]);
      setActiveChatId(fallbackId);
      setIsLoading(false);
      
      // Call API separately for this fallback chat
      setTimeout(() => {
        setIsLoading(true);
        fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                { 
                  parts: [
                    { 
                      text: `
You are a friendly, conversational assistant named Giggity. Your goal is to be helpful, friendly, and to remember important details about the user.

MEMORY CONTEXT (important information about the user to remember):
${JSON.stringify(memoryContext, null, 2)}

CONVERSATION HISTORY:
${[userMsg].map(msg => `User: ${msg.text}`).join('\n')}

USER INPUT:
${textToSend}

INSTRUCTIONS:
1. Respond naturally to the user's message.
2. If you learn new information about the user, remember it in your memory.
3. IMPORTANT: Return your response in JSON format with two fields:
   - "response": Your friendly response to show the user
   - "memory_update": JSON object with any new information to add to memory context (or empty if nothing new)

Example:
{
  "response": "Nice to meet you, John! I'll remember that you like hiking.",
  "memory_update": {
    "userName": "John",
    "userInterests": ["hiking"]
  }
}
` 
                    }
                  ]
                }
              ],
            }),
          }
        )
          .then(response => response.json())
          .then(data => {
            let botReply = 'Sorry, I couldn\'t process that.';
            let memoryUpdate = {};
            
            if (data.candidates && data.candidates[0]?.content?.parts && data.candidates[0].content.parts[0]?.text) {
              try {
                // Try to parse the JSON response
                const rawText = data.candidates[0].content.parts[0].text;
                console.log('Fallback API response raw text:', rawText.substring(0, 200) + '...');
                
                // Extract the JSON part from the text (in case model outputs extra text)
                const jsonMatch = rawText.match(/({[\s\S]*})/);
                
                if (jsonMatch) {
                  console.log('JSON match found in fallback');
                  try {
                    const parsedResponse = JSON.parse(jsonMatch[0]);
                    console.log('Successfully parsed JSON in fallback');
                    
                    if (parsedResponse.response) {
                      botReply = parsedResponse.response;
                      console.log('Bot reply set from response field in fallback');
                    }
                    
                    // Update memory context if any new information
                    if (parsedResponse.memory_update) {
                      console.log('Memory update found in fallback:', JSON.stringify(parsedResponse.memory_update));
                      if (Object.keys(parsedResponse.memory_update).length > 0) {
                        updateMemoryContext(parsedResponse.memory_update);
                        console.log('Memory context updated from fallback');
                      } else {
                        console.log('Memory update was empty object in fallback');
                      }
                    } else {
                      console.log('No memory_update field in parsed fallback response');
                    }
                  } catch (parseError) {
                    console.log('Error parsing JSON match in fallback:', parseError);
                    botReply = rawText;
                  }
                } else {
                  // If no JSON found, use the raw text as response
                  console.log('No JSON match found in fallback response');
                  botReply = rawText;
                }
              } catch (error) {
                // If parsing fails, use the raw text
                botReply = data.candidates[0].content.parts[0].text;
                console.log('Failed to parse bot response as JSON in fallback call:', error);
              }
            }
            
            const botMsg: Message = {
              id: Date.now().toString(),
              text: botReply,
              sender: 'bot',
              timestamp: Date.now(),
            };
            
            setChats(prevChats => {
              const updatedChats = [...prevChats];
              const chatToUpdate = updatedChats.find(c => c.id === fallbackId);
              if (chatToUpdate) {
                chatToUpdate.messages = [...chatToUpdate.messages, botMsg];
                return updatedChats;
              }
              return prevChats;
            });
          })
          .catch(error => {
            console.log('Handling API error gracefully');
            
            const errorMsg: Message = {
              id: Date.now().toString(),
              text: 'Sorry, there was an error connecting to the AI service.',
              sender: 'bot',
              timestamp: Date.now(),
            };
            
            setChats(prevChats => {
              const updatedChats = [...prevChats];
              const chatToUpdate = updatedChats.find(c => c.id === fallbackId);
              if (chatToUpdate) {
                chatToUpdate.messages = [...chatToUpdate.messages, errorMsg];
                return updatedChats;
              }
              return prevChats;
            });
          })
          .finally(() => {
            setIsLoading(false);
          });
      }, 500);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={styles.messageRow}>
      <View 
        style={[
          styles.messageContainer, 
          item.sender === 'user' ? styles.userMessage : styles.botMessage
        ]}
      >
        <ThemedText style={item.sender === 'user' ? styles.userMessageText : styles.botMessageText}>
          {item.text}
        </ThemedText>
        <ThemedText style={styles.timestamp}>
          {formatTime(item.timestamp)}
        </ThemedText>
      </View>
    </View>
  );

  const renderChatItem = (chat: Chat) => (
    <Pressable 
      key={chat.id}
      style={[
        styles.chatItem,
        chat.id === activeChatId && styles.activeChatItem
      ]}
      onPress={() => {
        setActiveChatId(chat.id);
        setShowChatList(false);
      }}
    >
      <View style={styles.chatItemContent}>
        <ThemedText style={styles.chatItemTitle} numberOfLines={1}>
          {chat.title}
        </ThemedText>
        <ThemedText style={styles.chatItemDate}>
          {formatDate(chat.createdAt)}
        </ThemedText>
      </View>
      <Pressable 
        style={styles.chatItemDelete}
        onPress={() => deleteChat(chat.id)}
      >
        <Ionicons name="trash-bin-outline" size={16} color="#888" />
      </Pressable>
    </Pressable>
  );

  // Drawer slide-in translation
  const translateX = drawerAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [-300, 0],
  });

  // Load memory context from AsyncStorage
  const loadMemoryContext = async () => {
    try {
      const storedMemory = await AsyncStorage.getItem('memory_context');
      if (storedMemory) {
        const parsedMemory = JSON.parse(storedMemory);
        setMemoryContext(parsedMemory);
      }
    } catch (error) {
      console.log('Failed to load memory context:', error);
    }
  };

  // Save memory context to AsyncStorage
  const saveMemoryContext = async (contextToSave?: MemoryContext) => {
    try {
      const dataToSave = contextToSave || memoryContext;
      await AsyncStorage.setItem('memory_context', JSON.stringify(dataToSave));
      console.log('Memory context saved successfully:', JSON.stringify(dataToSave));
    } catch (error) {
      console.log('Failed to save memory context:', error);
    }
  };

  // Update memory context with new information
  const updateMemoryContext = (newInfo: Partial<MemoryContext>) => {
    console.log('Updating memory context with:', JSON.stringify(newInfo));
    setMemoryContext(prev => {
      const updated = { ...prev };
      
      // Merge arrays instead of overwriting
      Object.keys(newInfo).forEach(key => {
        if (key === 'lastUpdated') return; // Skip lastUpdated
        
        const newValue = newInfo[key as keyof MemoryContext];
        const prevValue = prev[key as keyof MemoryContext];
        
        if (Array.isArray(newValue) && Array.isArray(prevValue)) {
          // Merge arrays and remove duplicates
          (updated as any)[key] = [...new Set([...prevValue, ...newValue])];
        } else if (typeof newValue === 'object' && newValue !== null && typeof prevValue === 'object' && prevValue !== null) {
          // Merge objects
          (updated as any)[key] = { ...prevValue, ...newValue };
        } else {
          // Replace primitive values
          (updated as any)[key] = newValue;
        }
      });
      
      updated.lastUpdated = Date.now();
      
      console.log('Previous memory context:', JSON.stringify(prev));
      console.log('New memory context:', JSON.stringify(updated));
      
      // Save immediately after updating
      setTimeout(() => {
        saveMemoryContext(updated);
      }, 100);
      
      return updated;
    });
  };

  // Function to clear memory context
  const clearMemoryContext = async () => {
    const clearedContext = { lastUpdated: Date.now() };
    setMemoryContext(clearedContext);
    await saveMemoryContext(clearedContext);
    setShowMemoryModal(false);
    console.log('Memory context cleared and saved');
  };

  // Format complex objects for display
  const formatValueForDisplay = (value: any): string => {
    if (value === null || value === undefined) {
      return 'null';
    }
    
    if (typeof value === 'object') {
      if (Array.isArray(value)) {
        return `[${value.map(item => formatValueForDisplay(item)).join(', ')}]`;
      } else {
        try {
          return JSON.stringify(value, null, 2);
        } catch (e) {
          return 'Complex object';
        }
      }
    }
    
    return String(value);
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {activeChat ? (
          <Pressable 
            style={styles.chatSelector}
            onPress={() => setShowChatList(!showChatList)}
          >
            <Ionicons 
              name="chatbubble-ellipses-outline" 
              size={18} 
              color="#888" 
              style={styles.chatIcon}
            />
            <ThemedText style={styles.title} numberOfLines={1}>
              {activeChat.title}
            </ThemedText>
            <Ionicons 
              name={showChatList ? "menu" : "menu-outline"} 
              size={16} 
              color="#666" 
            />
          </Pressable>
        ) : (
          <View style={styles.emptyHeaderLeft}>
            <ThemedText style={styles.headerTitle}>Giggity Chat</ThemedText>
          </View>
        )}
        
        {activeChat ? (
          <View style={styles.headerButtons}>
            <Pressable 
              onPress={() => setShowMemoryModal(true)}
              style={styles.headerButton}
            >
              <Ionicons name="bookmark-outline" size={20} color="#888" />
            </Pressable>
            <Pressable 
              onPress={createNewChat} 
              style={styles.headerButton}
            >
              <Ionicons name="add-outline" size={20} color="#888" />
            </Pressable>
            <Pressable 
              onPress={clearCurrentChat} 
              style={styles.headerButton}
            >
              <Ionicons name="trash-outline" size={16} color="#888" />
            </Pressable>
          </View>
        ) : (
          <View style={styles.headerButtons}>
            <Pressable 
              onPress={() => setShowMemoryModal(true)}
              style={styles.headerButton}
            >
              <Ionicons name="bookmark-outline" size={20} color="#888" />
            </Pressable>
            <Pressable 
              onPress={handleStartNewChat}
              style={styles.headerCreateButton}
            >
              <Ionicons name="add-circle" size={18} color="#fff" />
              <ThemedText style={styles.headerCreateButtonText}>New Chat</ThemedText>
            </Pressable>
          </View>
        )}
      </ThemedView>

      <View style={styles.contentContainer}>
        {/* Chat List Drawer */}
        {showChatList && (
          <Animated.View
            style={[
              styles.chatListDrawer,
              { transform: [{ translateX }] }
            ]}
          >
            <View style={styles.chatListHeader}>
              <ThemedText style={styles.chatListTitle}>Your Chats</ThemedText>
              <Pressable 
                onPress={createNewChat}
                style={styles.newChatButton}
              >
                <Ionicons name="add" size={18} color="#fff" />
                <ThemedText style={styles.newChatButtonText}>New</ThemedText>
              </Pressable>
            </View>
            
            <ScrollView style={styles.chatList}>
              {chats.length > 0 ? (
                chats.map(renderChatItem)
              ) : (
                <ThemedText style={styles.noChatText}>No chats yet</ThemedText>
              )}
            </ScrollView>
          </Animated.View>
        )}

        {/* Main Chat Area */}
        <View style={styles.chatArea}>
          {activeChat ? (
            <FlatList
              ref={flatListRef}
              data={activeChat.messages}
              renderItem={renderMessage}
              keyExtractor={item => item.id}
              style={styles.messagesList}
              contentContainerStyle={styles.messagesListContent}
            />
          ) : (
            <ThemedView style={styles.emptyState}>
              <Ionicons name="chatbubble-ellipses-outline" size={60} color="#444" style={styles.emptyStateIcon} />
              <ThemedText style={styles.emptyStateText}>
                No Active Conversations
              </ThemedText>
              <ThemedText style={styles.emptyStateSubText}>
                Type a message below to start a new chat
              </ThemedText>
              <Pressable 
                onPress={handleStartNewChat} 
                style={styles.newChatPrimaryButton}
              >
                <Ionicons name="add-circle" size={24} color="#fff" />
                <ThemedText style={styles.newChatPrimaryButtonText}>
                  Create New Chat
                </ThemedText>
              </Pressable>
              <Animated.View 
                style={[
                  styles.typeHintContainer,
                  { 
                    opacity: arrowAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.4, 1]
                    }),
                    transform: [{
                      translateY: arrowAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 10]
                      })
                    }]
                  }
                ]}
              >
                <Ionicons name="arrow-down" size={24} color="#666" />
              </Animated.View>
            </ThemedView>
          )}
        </View>
      </View>
      
      {/* Always show the input bar, regardless of whether a chat exists */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.keyboardAvoidingView}
      >
        <ThemedView style={[styles.inputContainer, { paddingBottom: Math.max(12, insets.bottom + 8) }]}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder={activeChat ? "Type a message..." : "Type to start a new chat..."}
            placeholderTextColor="#6c757d"
            multiline
            textAlignVertical="top"
          />
          <Pressable 
            onPress={handleSendButtonPress}
            disabled={isLoading || inputText.trim() === ''}
            style={[
              styles.sendButton, 
              (isLoading || inputText.trim() === '') && styles.disabledButton
            ]}
          >
            {isLoading ? (
              <ThemedText style={styles.loadingDots}>...</ThemedText>
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </Pressable>
        </ThemedView>
      </KeyboardAvoidingView>

      {/* Overlay when drawer is open */}
      {showChatList && (
        <Pressable 
          style={styles.overlay}
          onPress={() => setShowChatList(false)}
        />
      )}

      {/* Memory Context Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showMemoryModal}
        onRequestClose={() => setShowMemoryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.memoryModal}>
            <View style={styles.memoryModalHeader}>
              <ThemedText style={styles.memoryModalTitle}>
                Bot Memory
              </ThemedText>
              <Pressable 
                onPress={() => setShowMemoryModal(false)}
                style={styles.closeModalButton}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            
            <ScrollView style={styles.memoryContent}>
              {Object.keys(memoryContext).length <= 1 ? (
                <View>
                  <ThemedText style={styles.emptyMemoryText}>
                    No memory stored yet. Chat with the bot to build its memory.
                  </ThemedText>
                  <ThemedText style={styles.memoryHintText}>
                    Start a conversation and tell the bot about yourself - your name, interests, important dates, or preferences. The bot will remember this information for future conversations.
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.memoryItemsContainer}>
                  {/* Summary at the top */}
                  <View style={styles.memorySummary}>
                    <ThemedText style={styles.memorySummaryTitle}>
                      📋 Memory Summary
                    </ThemedText>
                    <ThemedText style={styles.memorySummaryText}>
                      {Object.keys(memoryContext).length - 1} items stored • Last updated: {new Date(memoryContext.lastUpdated).toLocaleDateString()}
                    </ThemedText>
                  </View>

                  {memoryContext.userName && (
                    <View style={styles.memoryItem}>
                      <ThemedText style={styles.memoryLabel}>Name:</ThemedText>
                      <ThemedText style={styles.memoryValue}>{memoryContext.userName}</ThemedText>
                    </View>
                  )}
                  
                  {memoryContext.userInterests && Array.isArray(memoryContext.userInterests) && memoryContext.userInterests.length > 0 && (
                    <View style={styles.memoryItem}>
                      <ThemedText style={styles.memoryLabel}>Interests:</ThemedText>
                      <View>
                        {memoryContext.userInterests.map((interest, index) => (
                          <ThemedText key={index} style={styles.memoryValue}>• {interest}</ThemedText>
                        ))}
                      </View>
                    </View>
                  )}
                  
                  {memoryContext.importantDates && Array.isArray(memoryContext.importantDates) && memoryContext.importantDates.length > 0 && (
                    <View style={styles.memoryItem}>
                      <ThemedText style={styles.memoryLabel}>Important Dates:</ThemedText>
                      <View>
                        {memoryContext.importantDates.map((item, index) => (
                          <ThemedText key={index} style={styles.memoryValue}>
                            • {item.description}: {item.date}
                          </ThemedText>
                        ))}
                      </View>
                    </View>
                  )}
                  
                  {memoryContext.preferences && typeof memoryContext.preferences === 'object' && Object.keys(memoryContext.preferences).length > 0 && (
                    <View style={styles.memoryItem}>
                      <ThemedText style={styles.memoryLabel}>Preferences:</ThemedText>
                      <View>
                        {Object.entries(memoryContext.preferences).map(([key, value], index) => (
                          <ThemedText key={index} style={styles.memoryValue}>
                            • {key}: {formatValueForDisplay(value)}
                          </ThemedText>
                        ))}
                      </View>
                    </View>
                  )}
                  
                  {memoryContext.facts && typeof memoryContext.facts === 'object' && Object.keys(memoryContext.facts).length > 0 && (
                    <View style={styles.memoryItem}>
                      <ThemedText style={styles.memoryLabel}>Facts:</ThemedText>
                      <View>
                        {Object.entries(memoryContext.facts).map(([key, value], index) => (
                          <ThemedText key={index} style={styles.memoryValue}>
                            • {key}: {formatValueForDisplay(value)}
                          </ThemedText>
                        ))}
                      </View>
                    </View>
                  )}
                  
                  {/* Display any other properties not explicitly handled */}
                  {Object.entries(memoryContext)
                    .filter(([key]) => !['userName', 'userInterests', 'importantDates', 'preferences', 'facts', 'lastUpdated'].includes(key))
                    .map(([key, value], index) => (
                      <View key={index} style={styles.memoryItem}>
                        <ThemedText style={styles.memoryLabel}>{key}:</ThemedText>
                        <ThemedText style={styles.memoryValue}>
                          {formatValueForDisplay(value)}
                        </ThemedText>
                      </View>
                    ))
                  }

                  {/* Complete Memory Dump for debugging */}
                  <View style={styles.memoryItem}>
                    <ThemedText style={styles.memoryLabel}>🔍 Complete Memory Data:</ThemedText>
                    <ScrollView style={styles.memoryJsonContainer} horizontal={true}>
                      <ThemedText style={styles.memoryJsonText}>
                        {JSON.stringify(memoryContext, null, 2)}
                      </ThemedText>
                    </ScrollView>
                  </View>
                  
                  <ThemedText style={styles.memoryTimestamp}>
                    Last updated: {new Date(memoryContext.lastUpdated).toLocaleString()}
                  </ThemedText>
                </View>
              )}
            </ScrollView>
            
            <View style={styles.memoryButtonsContainer}>
              <Pressable 
                onPress={loadMemoryContext}
                style={[styles.memoryActionButton, { backgroundColor: '#3498db' }]}
              >
                <Ionicons name="refresh-outline" size={18} color="#fff" />
                <ThemedText style={styles.memoryActionButtonText}>
                  Refresh Memory
                </ThemedText>
              </Pressable>
              
              <Pressable 
                onPress={clearMemoryContext}
                style={[styles.memoryActionButton, { backgroundColor: '#e74c3c' }]}
              >
                <Ionicons name="trash-outline" size={18} color="#fff" />
                <ThemedText style={styles.memoryActionButtonText}>
                  Clear Memory
                </ThemedText>
              </Pressable>
            </View>
            
            {/* Test and Debug buttons */}
            <View style={styles.memoryButtonsContainer}>
              <Pressable 
                onPress={() => {
                  // Test memory update
                  const testMemory = {
                    userName: "Test User",
                    userInterests: ["testing", "debugging"],
                    facts: { testFact: "This is a test fact" }
                  };
                  updateMemoryContext(testMemory);
                  console.log('Test memory update applied');
                }}
                style={[styles.memoryActionButton, { backgroundColor: '#f39c12' }]}
              >
                <Ionicons name="flask-outline" size={18} color="#fff" />
                <ThemedText style={styles.memoryActionButtonText}>
                  Test Memory
                </ThemedText>
              </Pressable>
              
              <Pressable 
                onPress={() => {
                  console.log('FULL MEMORY CONTEXT:', JSON.stringify(memoryContext, null, 2));
                  console.log('MEMORY KEYS:', Object.keys(memoryContext));
                  console.log('MEMORY ENTRIES:', Object.entries(memoryContext));
                }}
                style={[styles.memoryActionButton, { backgroundColor: '#95a5a6' }]}
              >
                <Ionicons name="code-outline" size={18} color="#fff" />
                <ThemedText style={styles.memoryActionButtonText}>
                  Debug Log
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Math.max(20, screenWidth * 0.05),
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  title: {
    fontSize: isSmallScreen ? 14 : 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginRight: 6,
    marginLeft: 8,
    maxWidth: screenWidth * 0.5,
  },
  chatSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  chatIcon: {
    marginRight: 2,
    color: '#6c757d',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  chatArea: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  messagesListContent: {
    padding: 12,
    paddingBottom: 80, // Extra padding to ensure messages don't get covered by input
  },
  messageRow: {
    marginBottom: 12,
  },
  messageContainer: {
    padding: isSmallScreen ? 10 : 12,
    borderRadius: 8,
    maxWidth: screenWidth * 0.8,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#3498db',
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  userMessageText: {
    color: '#fff',
    fontSize: isSmallScreen ? 14 : 15,
    lineHeight: isSmallScreen ? 20 : 22,
  },
  botMessageText: {
    color: '#2c3e50',
    fontSize: isSmallScreen ? 14 : 15,
    lineHeight: isSmallScreen ? 20 : 22,
  },
  timestamp: {
    fontSize: 10,
    color: '#6c757d',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: Math.max(20, screenWidth * 0.05),
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  input: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: isSmallScreen ? 8 : 10,
    minHeight: 40,
    maxHeight: screenHeight * 0.15,
    color: '#2c3e50',
    fontSize: isSmallScreen ? 14 : 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  sendButton: {
    marginLeft: 8,
    backgroundColor: '#3498db',
    width: isSmallScreen ? 32 : 36,
    height: isSmallScreen ? 32 : 36,
    borderRadius: isSmallScreen ? 16 : 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#95a5a6',
  },
  loadingDots: {
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
  },
  emptyStateIcon: {
    marginBottom: 20,
    opacity: 0.7,
    color: '#6c757d',
  },
  emptyStateText: {
    color: '#2c3e50',
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
  },
  emptyStateSubText: {
    color: '#6c757d',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
  },
  newChatPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498db',
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 28,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  newChatPrimaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1,
  },
  chatListDrawer: {
    width: Math.min(screenWidth * 0.75, 300),
    backgroundColor: '#ffffff',
    height: '100%',
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 2,
    borderRightWidth: 1,
    borderRightColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 2,
      height: 0,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  chatListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
  },
  chatListTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498db',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  newChatButtonText: {
    color: '#fff',
    marginLeft: 4,
    fontSize: 12,
  },
  chatList: {
    flex: 1,
  },
  chatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  activeChatItem: {
    backgroundColor: '#f8f9fa',
  },
  chatItemContent: {
    flex: 1,
  },
  chatItemTitle: {
    fontSize: 14,
    color: '#2c3e50',
    marginBottom: 4,
  },
  chatItemDate: {
    fontSize: 11,
    color: '#6c757d',
  },
  chatItemDelete: {
    padding: 8,
  },
  noChatText: {
    textAlign: 'center',
    padding: 20,
    color: '#6c757d',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
    textAlign: 'left',
  },
  emptyHeaderLeft: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  headerCreateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498db',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  headerCreateButtonText: {
    color: '#fff',
    fontWeight: '500',
    marginLeft: 6,
    fontSize: 14,
  },
  typeHintContainer: {
    position: 'absolute',
    bottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  memoryModal: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 20,
    width: '80%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
  },
  memoryModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  memoryModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  closeModalButton: {
    padding: 8,
    backgroundColor: '#3498db',
    borderRadius: 20,
  },
  memoryContent: {
    flex: 1,
  },
  emptyMemoryText: {
    color: '#6c757d',
    fontSize: 16,
    textAlign: 'center',
  },
  memoryItemsContainer: {
    flex: 1,
  },
  memoryDebugInfo: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    marginBottom: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  memoryDebugText: {
    color: '#6c757d',
    fontSize: 12,
  },
  memoryItem: {
    marginBottom: 15,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#3498db',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  memoryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  memoryValue: {
    color: '#495057',
    fontSize: 14,
    marginBottom: 4,
  },
  memoryTimestamp: {
    color: '#6c757d',
    fontSize: 12,
    textAlign: 'right',
    marginTop: 15,
  },
  clearMemoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e74c3c',
    padding: 12,
    borderRadius: 16,
    marginTop: 10,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  clearMemoryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 10,
  },
  keyboardAvoidingView: {
    flex: 0,
  },
  memoryHintText: {
    color: '#6c757d',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  memorySummary: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 3,
    borderLeftColor: '#2196f3',
  },
  memorySummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1976d2',
    marginBottom: 4,
  },
  memorySummaryText: {
    fontSize: 12,
    color: '#424242',
  },
  memoryJsonContainer: {
    backgroundColor: '#f5f5f5',
    borderRadius: 4,
    padding: 8,
    marginTop: 8,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  memoryJsonText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 10,
    color: '#424242',
    lineHeight: 14,
  },
  memoryButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    gap: 10,
  },
  memoryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  memoryActionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 8,
  },
}); 