import { StyleSheet, View, ScrollView, TouchableOpacity, TextInput, Animated, Modal, Dimensions } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { useState, useRef, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;
const isLargeScreen = screenWidth > 414;

interface TodoItem {
  id: number;
  text: string;
  done: boolean;
}

interface ProgressData {
  day: string;
  date: string;
  tasks: number;
  completed: number;
  percentage: number;
}

interface DailyTaskData {
  date: string;
  tasks: TodoItem[];
}

export function HomeSections() {
  const [todoItems, setTodoItems] = useState<TodoItem[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskHistory, setTaskHistory] = useState<DailyTaskData[]>([]);
  
  // Load data on component mount
  useEffect(() => {
    loadTodaysTasks();
    loadTaskHistory();
  }, []);
  
  // Save today's tasks whenever todoItems changes
  useEffect(() => {
    saveTodaysTasks();
    updateTaskHistory();
  }, [todoItems]);

  const toggleTodo = (id: number) => {
    setTodoItems(todos => 
      todos.map(todo => 
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );
  };

  const deleteTodo = (id: number) => {
    setTodoItems(todos => todos.filter(todo => todo.id !== id));
  };

  const addNewTask = () => {
    if (newTaskText.trim()) {
      const newTask: TodoItem = {
        id: Date.now(),
        text: newTaskText.trim(),
        done: false
      };
      setTodoItems([...todoItems, newTask]);
      setNewTaskText('');
      setShowAddTask(false);
    }
  };

  // Load today's tasks from storage
  const loadTodaysTasks = async () => {
    try {
      const today = new Date().toDateString();
      const storedTasks = await AsyncStorage.getItem(`tasks_${today}`);
      if (storedTasks) {
        setTodoItems(JSON.parse(storedTasks));
      } else {
        // Initialize with sample tasks for first time users
        const defaultTasks = [
          { id: 1, text: "Take morning medication", done: false },
          { id: 2, text: "Call family member", done: false },
          { id: 3, text: "Attend physical therapy", done: false },
        ];
        setTodoItems(defaultTasks);
      }
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  };
  
  // Save today's tasks to storage
  const saveTodaysTasks = async () => {
    try {
      const today = new Date().toDateString();
      await AsyncStorage.setItem(`tasks_${today}`, JSON.stringify(todoItems));
    } catch (error) {
      console.error('Failed to save tasks:', error);
    }
  };
  
  // Load task history from storage
  const loadTaskHistory = async () => {
    try {
      const storedHistory = await AsyncStorage.getItem('task_history');
      if (storedHistory) {
        setTaskHistory(JSON.parse(storedHistory));
      }
    } catch (error) {
      console.error('Failed to load task history:', error);
    }
  };
  
  // Update task history with today's data
  const updateTaskHistory = async () => {
    try {
      const today = new Date().toDateString();
      const todayData: DailyTaskData = {
        date: today,
        tasks: todoItems
      };
      
      const updatedHistory = taskHistory.filter(day => day.date !== today);
      updatedHistory.push(todayData);
      
      // Keep only last 30 days
      const sortedHistory = updatedHistory
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 30);
      
      setTaskHistory(sortedHistory);
      await AsyncStorage.setItem('task_history', JSON.stringify(sortedHistory));
    } catch (error) {
      console.error('Failed to update task history:', error);
    }
  };
  
  // Generate real progress data from task history
  const getProgressData = (): ProgressData[] => {
    const data: ProgressData[] = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateString = date.toDateString();
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      // Find data for this day
      let dayData;
      if (i === 0) {
        // Today - use current todoItems
        dayData = { date: dateString, tasks: todoItems };
      } else {
        // Past days - look in history
        dayData = taskHistory.find(day => day.date === dateString);
      }
      
      if (dayData && dayData.tasks.length > 0) {
        const completed = dayData.tasks.filter(task => task.done).length;
        const total = dayData.tasks.length;
        const percentage = Math.round((completed / total) * 100);
        
        data.push({
          day: dayName,
          date: dateString,
          tasks: total,
          completed,
          percentage
        });
      } else {
        // No data for this day
        data.push({
          day: dayName,
          date: dateString,
          tasks: 0,
          completed: 0,
          percentage: 0
        });
      }
    }
    
    return data;
  };
  
  const progressData = getProgressData();

  const completedCount = todoItems.filter(item => item.done).length;
  const totalCount = todoItems.length;

  return (
    <View style={styles.container}>
      {/* Daily Overview Card */}
      <View style={styles.overviewCard}>
        <View style={styles.overviewHeader}>
          <View>
            <ThemedText style={styles.overviewTitle}>Today's Overview</ThemedText>
            <ThemedText style={styles.overviewDate}>
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </ThemedText>
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressCircle}>
              <ThemedText style={styles.progressText}>{completedCount}/{totalCount}</ThemedText>
            </View>
            <ThemedText style={styles.progressLabel}>Tasks Done</ThemedText>
          </View>
        </View>
      </View>

       {/* Daily Progress Chart */}
       <View style={styles.section}>
         <ThemedText style={styles.sectionTitle}>Daily Progress</ThemedText>
         <View style={styles.chartCard}>
           <View style={styles.chartHeader}>
             <ThemedText style={styles.chartSubtitle}>Last 7 Days Task Completion</ThemedText>
             <View style={styles.averageContainer}>
               <ThemedText style={styles.averageLabel}>Avg</ThemedText>
               <ThemedText style={styles.averageValue}>
                 {(() => {
                   const daysWithTasks = progressData.filter(day => day.tasks > 0);
                   if (daysWithTasks.length === 0) return '0%';
                   return Math.round(daysWithTasks.reduce((sum, day) => sum + day.percentage, 0) / daysWithTasks.length) + '%';
                 })()}
               </ThemedText>
             </View>
           </View>
           
           <View style={styles.chartContainer}>
             {progressData.map((day, index) => (
               <View key={index} style={styles.chartBar}>
                 <View style={styles.barContainer}>
                   {day.tasks > 0 ? (
                     <>
                       <View 
                         style={[
                           styles.progressBar,
                           { 
                             height: `${Math.max(day.percentage, 5)}%`,
                             backgroundColor: '#e9ecef'
                           }
                         ]}
                       >
                         <View 
                           style={[
                             styles.completedBar,
                             { 
                               height: `${day.percentage}%`,
                               backgroundColor: index === 6 ? '#3498db' : day.percentage >= 80 ? '#2ecc71' : day.percentage >= 50 ? '#f39c12' : day.percentage > 0 ? '#e74c3c' : '#e9ecef'
                             }
                           ]}
                         />
                       </View>
                       <ThemedText style={styles.percentageText}>{day.percentage}%</ThemedText>
                     </>
                   ) : (
                     <>
                       <View style={[styles.progressBar, styles.noDataBar]}>
                         <Ionicons name="remove-outline" size={12} color="#6c757d" />
                       </View>
                       <ThemedText style={styles.percentageText}>-</ThemedText>
                     </>
                   )}
                 </View>
                 <ThemedText style={[styles.dayLabel, index === 6 && styles.todayLabel]}>
                   {day.day}
                 </ThemedText>
                 <ThemedText style={styles.taskCount}>
                   {day.tasks > 0 ? `${day.completed}/${day.tasks}` : 'No tasks'}
                 </ThemedText>
               </View>
             ))}
           </View>
           
           <View style={styles.chartLegend}>
             <View style={styles.legendItem}>
               <View style={[styles.legendDot, { backgroundColor: '#2ecc71' }]} />
               <ThemedText style={styles.legendText}>Excellent (80%+)</ThemedText>
             </View>
             <View style={styles.legendItem}>
               <View style={[styles.legendDot, { backgroundColor: '#f39c12' }]} />
               <ThemedText style={styles.legendText}>Good (50-79%)</ThemedText>
             </View>
             <View style={styles.legendItem}>
               <View style={[styles.legendDot, { backgroundColor: '#e74c3c' }]} />
               <ThemedText style={styles.legendText}>Needs Focus (&lt;50%)</ThemedText>
             </View>
           </View>
         </View>
       </View>

      {/* Today's Tasks */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Today's Tasks</ThemedText>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setShowAddTask(true)}
          >
            <Ionicons name="add" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.tasksCard}>
          {todoItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-circle-outline" size={48} color="#6c757d" />
              <ThemedText style={styles.emptyStateText}>No tasks for today</ThemedText>
              <ThemedText style={styles.emptyStateSubtext}>Add a task to get started</ThemedText>
            </View>
          ) : (
            <ScrollView style={styles.tasksList} showsVerticalScrollIndicator={false}>
              {todoItems.map((todo) => (
                <View key={todo.id} style={styles.taskItem}>
                  <TouchableOpacity
                    style={styles.taskCheckbox}
                    onPress={() => toggleTodo(todo.id)}
                  >
                    <Ionicons 
                      name={todo.done ? "checkmark-circle" : "ellipse-outline"} 
                      size={24} 
                      color={todo.done ? "#2ecc71" : "#6c757d"} 
                    />
                  </TouchableOpacity>
                  <View style={styles.taskContent}>
                    <ThemedText style={[
                      styles.taskText,
                      todo.done && styles.taskTextCompleted
                    ]}>
                      {todo.text}
                    </ThemedText>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteTodo(todo.id)}
                  >
                    <Ionicons name="trash-outline" size={18} color="#e74c3c" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Add Task Modal */}
      <Modal
        visible={showAddTask}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddTask(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText style={styles.modalTitle}>Add New Task</ThemedText>
              <TouchableOpacity 
                onPress={() => setShowAddTask(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="#6c757d" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.taskInput}
              value={newTaskText}
              onChangeText={setNewTaskText}
              placeholder="Enter task description..."
              placeholderTextColor="#6c757d"
              autoFocus={true}
              multiline={true}
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowAddTask(false);
                  setNewTaskText('');
                }}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.addTaskButton, !newTaskText.trim() && styles.addTaskButtonDisabled]}
                onPress={addNewTask}
                disabled={!newTaskText.trim()}
              >
                <ThemedText style={styles.addTaskButtonText}>Add Task</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  
  // Overview Card
  overviewCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: isSmallScreen ? 16 : 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overviewTitle: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  overviewDate: {
    fontSize: isSmallScreen ? 14 : 16,
    color: '#6c757d',
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressCircle: {
    width: isSmallScreen ? 50 : 60,
    height: isSmallScreen ? 50 : 60,
    borderRadius: isSmallScreen ? 25 : 30,
    backgroundColor: '#3498db20',
    borderWidth: 3,
    borderColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: isSmallScreen ? 12 : 14,
    fontWeight: 'bold',
    color: '#3498db',
  },
  progressLabel: {
    fontSize: 12,
    color: '#6c757d',
  },

  // Sections
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: isSmallScreen ? 18 : 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  addButton: {
    backgroundColor: '#3498db',
    width: isSmallScreen ? 32 : 36,
    height: isSmallScreen ? 32 : 36,
    borderRadius: isSmallScreen ? 16 : 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

   // Progress Chart
   chartCard: {
     backgroundColor: '#ffffff',
     borderRadius: 16,
     padding: isSmallScreen ? 16 : 20,
     shadowColor: '#000',
     shadowOffset: {
       width: 0,
       height: 2,
     },
     shadowOpacity: 0.1,
     shadowRadius: 3.84,
     elevation: 5,
   },
   chartHeader: {
     flexDirection: 'row',
     justifyContent: 'space-between',
     alignItems: 'center',
     marginBottom: 24, // Increased margin to prevent overlap
   },
   chartSubtitle: {
     fontSize: isSmallScreen ? 14 : 16,
     color: '#6c757d',
     fontWeight: '500',
   },
   averageContainer: {
     alignItems: 'center',
     minWidth: 60, // Ensure minimum width for the average display
     zIndex: 1, // Ensure it stays above chart bars
   },
   averageLabel: {
     fontSize: 12,
     color: '#6c757d',
     marginBottom: 2,
   },
   averageValue: {
     fontSize: isSmallScreen ? 16 : 18,
     fontWeight: 'bold',
     color: '#3498db',
   },
   chartContainer: {
     flexDirection: 'row',
     justifyContent: 'space-between',
     alignItems: 'flex-end',
     height: 140, // Increased height to prevent overlap
     marginBottom: 20,
     paddingHorizontal: 5,
     marginTop: 10, // Add some top margin for spacing
   },
   chartBar: {
     flex: 1,
     alignItems: 'center',
     marginHorizontal: 2,
   },
   barContainer: {
     width: '100%',
     height: 100, // Increased to match the larger chart container
     justifyContent: 'flex-end',
     alignItems: 'center',
     marginBottom: 8,
   },
   progressBar: {
     width: isSmallScreen ? 20 : 24,
     backgroundColor: '#e9ecef',
     borderRadius: isSmallScreen ? 10 : 12,
     justifyContent: 'flex-end',
     overflow: 'hidden',
   },
   completedBar: {
     width: '100%',
     borderRadius: isSmallScreen ? 10 : 12,
     minHeight: 4,
   },
   percentageText: {
     fontSize: 10,
     color: '#6c757d',
     marginTop: 4,
     fontWeight: '600',
   },
   dayLabel: {
     fontSize: 12,
     color: '#6c757d',
     fontWeight: '600',
     marginBottom: 2,
   },
   todayLabel: {
     color: '#3498db',
   },
   taskCount: {
     fontSize: 10,
     color: '#6c757d',
   },
   chartLegend: {
     flexDirection: 'row',
     justifyContent: 'space-around',
     flexWrap: 'wrap',
     paddingTop: 16,
     borderTopWidth: 1,
     borderTopColor: '#f8f9fa',
   },
   legendItem: {
     flexDirection: 'row',
     alignItems: 'center',
     marginBottom: 8,
   },
   legendDot: {
     width: 8,
     height: 8,
     borderRadius: 4,
     marginRight: 6,
   },
   legendText: {
     fontSize: 11,
     color: '#6c757d',
   },
   noDataBar: {
     height: 30,
     backgroundColor: '#f8f9fa',
     justifyContent: 'center',
     alignItems: 'center',
     borderWidth: 1,
     borderColor: '#e9ecef',
     borderStyle: 'dashed',
   },

  // Tasks
  tasksCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    minHeight: isSmallScreen ? 200 : 240,
    maxHeight: screenHeight * 0.4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tasksList: {
    flex: 1,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: isSmallScreen ? 12 : 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
    minHeight: 60,
  },
  taskCheckbox: {
    marginRight: 12,
    padding: 4,
  },
  taskContent: {
    flex: 1,
  },
  taskText: {
    fontSize: isSmallScreen ? 14 : 16,
    color: '#2c3e50',
    lineHeight: isSmallScreen ? 20 : 24,
  },
  taskTextCompleted: {
    textDecorationLine: 'line-through',
    color: '#6c757d',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateText: {
    fontSize: isSmallScreen ? 16 : 18,
    fontWeight: '600',
    color: '#6c757d',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    minHeight: screenHeight * 0.3,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  modalCloseButton: {
    padding: 4,
  },
  taskInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#2c3e50',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
  },
  addTaskButton: {
    flex: 1,
    backgroundColor: '#3498db',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  addTaskButtonDisabled: {
    backgroundColor: '#dee2e6',
  },
  addTaskButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});