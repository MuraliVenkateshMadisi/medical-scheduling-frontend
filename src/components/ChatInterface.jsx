import React, { useState, useEffect, useRef } from 'react';
import { getAgentResponse, finalizeBooking } from '../data/mockApi';
import AppointmentConfirmation from './AppointmentConfirmation';
import '../styles/Chat.css';

// Initial state of the conversation
const initialMessage = {
  sender: 'Agent',
  type: 'TEXT',
  text: 'Hi there! I am your Medical Scheduling Agent.',
  nextState: 'GREETING',
};

const ChatInterface = () => {
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState('');
  const [state, setState] = useState(initialMessage.nextState);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  
  // State for form data collection - stores reason, time, and patient contact details
  const [tempBookingData, setTempBookingData] = useState({ name: '', phone: '', email: '', reason: '' });

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
    // Send initial greeting after component mounts
    if (messages.length === 1 && state === 'GREETING') {
      handleSendMessage('START_CHAT');
    }
  }, [messages]);

  // Function to handle agent response logic
  const processAgentResponse = async (userMessage, currentState) => {
    setIsLoading(true);
    // Show typing indicator immediately
    setMessages(prev => [...prev, { sender: 'Agent', type: 'TYPING_START' }]); 
    
    // The mock API uses tempBookingData to simulate the context of the current attempt
    const response = await getAgentResponse(userMessage, currentState, tempBookingData);
    
    // Remove typing indicator and add the actual response
    setMessages(prev => prev.filter(msg => msg.type !== 'TYPING_START')); 
    setIsLoading(false);

    setMessages(prev => [...prev, { sender: 'Agent', ...response }]);
    setState(response.nextState); 
    
    // Update the reason for visit (Phase 1)
    if(currentState === 'REASON') {
        setTempBookingData(prev => ({...prev, reason: userMessage}));
    }
    
    // Handle 'start over' command (Edge Case: User changes mind)
    if (userMessage.toLowerCase().includes('start over')) {
        setState('GREETING');
        setMessages([initialMessage, { sender: 'Agent', type: 'TEXT', text: 'Starting a new conversation. What is the **reason** for your visit?' }]);
        setTempBookingData({ name: '', phone: '', email: '', reason: '' }); // Clear data
    }
  };

  // Main function to send message/handle user action
  const handleSendMessage = (userMessage) => {
    if (!userMessage.trim() || isLoading) return;

    // 1. Add user message to the chat (unless it's the START_CHAT signal)
    if(userMessage !== 'START_CHAT') {
        setMessages(prev => [...prev, { sender: 'User', type: 'TEXT', text: userMessage }]);
    }
    
    setInput('');
    
    // 2. Process the agent's response
    processAgentResponse(userMessage, state);
  };

  // Handler for rich message buttons (Phase 2: selecting a time slot)
  const handleSlotSelection = async (slot) => {
    if (isLoading) return;
    
    // User response for slot selection
    const userMessage = `I choose the slot on ${slot.text}.`;
    setMessages(prev => [...prev, { sender: 'User', type: 'TEXT', text: userMessage }]);
    
    // Store the selected slot time
    const updatedBookingData = {...tempBookingData, time: slot.time};
    setTempBookingData(updatedBookingData);
    
    // 3. Move the state to request patient details (Phase 3)
    setIsLoading(true);
    const response = await getAgentResponse('SLOT_SELECTED', 'SLOT_SELECTION', updatedBookingData);
    setIsLoading(false);
    
    setMessages(prev => [...prev, { sender: 'Agent', ...response }]);
    setState(response.nextState);
  };

  // Handler for submitting the patient details form (Final step)
  const handleFinalConfirmation = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    
    // Simple form validation
    if (!tempBookingData.name || !tempBookingData.phone || !tempBookingData.email) {
        setMessages(prev => [...prev, { sender: 'Agent', type: 'TEXT', text: 'Please ensure you provide your name, a valid phone number, and an email address to finalize your booking.' }]);
        return;
    }
    
    // User message before confirmation
    setMessages(prev => [...prev, { sender: 'User', type: 'TEXT', text: `My details are provided above. Confirm booking.` }]);
    
    setIsLoading(true);
    // Simulate API call to finalize the booking
    const finalResponse = await finalizeBooking(tempBookingData); 
    setIsLoading(false);
    
    // Render the Confirmation Component (AppointmentConfirmation.jsx)
    setMessages(prev => [...prev, { sender: 'Agent', type: 'CONFIRMED', confirmation: { ...tempBookingData, ...finalResponse.confirmation } }]);
    setState('BOOKED');
  };

  // Render a single message block
  const renderMessage = (msg, index) => {
    const isAgent = msg.sender === 'Agent';
    
    let content;

    if (msg.type === 'CONFIRMED') {
      content = <AppointmentConfirmation confirmation={msg.confirmation} />;
    } else if (msg.type === 'SLOTS' && isAgent) {
        // Phase 2: Rich message rendering for time slots
        content = (
            <>
                <p dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                <div className="slot-buttons">
                    {msg.slots.map(slot => (
                        <button key={slot.id} onClick={() => handleSlotSelection(slot)} disabled={isLoading}>
                            {slot.text} ({slot.duration} min)
                        </button>
                    ))}
                </div>
            </>
        );
    } else if (msg.type === 'API_ERROR' || msg.type === 'NO_SLOTS') {
        // Edge Case Handling: Clear, empathetic error messages
        content = <p className="error-text">🛑 {msg.text}</p>;
    } else if (msg.type === 'TYPING_START') {
        content = <p>Agent is thinking...</p>;
    } else {
      // Standard text message (including FAQ answers)
      content = <p dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />;
    }

    return (
      <div key={index} className={`message-bubble ${isAgent ? 'agent-message' : 'user-message'} ${msg.type === 'TYPING_START' ? 'typing-indicator' : ''}`}>
        {content}
      </div>
    );
  };

  // Render the patient details form (Phase 3 UI)
  const renderConfirmationForm = () => (
    <form onSubmit={handleFinalConfirmation} className="confirmation-form">
      <p>Please enter your details to finalize the appointment for **{new Date(tempBookingData.time).toLocaleString()}**:</p>
      <input
        type="text"
        placeholder="Full Name*"
        value={tempBookingData.name}
        onChange={(e) => setTempBookingData(p => ({ ...p, name: e.target.value }))}
        required
      />
      <input
        type="tel"
        placeholder="Phone Number*"
        value={tempBookingData.phone}
        onChange={(e) => setTempBookingData(p => ({ ...p, phone: e.target.value }))}
        required
      />
      <input
        type="email"
        placeholder="Email Address*"
        value={tempBookingData.email}
        onChange={(e) => setTempBookingData(p => ({ ...p, email: e.target.value }))}
        required
      />
      <button type="submit" disabled={isLoading}>Confirm Booking</button>
      <button type="button" className="cancel-button" onClick={() => handleSendMessage('start over')} disabled={isLoading}>
        Cancel / Start Over
      </button>
    </form>
  );

  // Render the input area based on the current state
  const renderInputArea = () => {
    // Phase 3: Display the form instead of the chat input
    if (state === 'CONFIRMATION_DETAILS') {
      return renderConfirmationForm();
    }
    
    // Phase 4: Once booked, just show a message
    if (state === 'BOOKED') {
        return (
            <div className='chat-input-area booked-message-area'>
                <p>Appointment is booked. Say **'start over'** to begin a new session.</p>
            </div>
        );
    }

    return (
      <div className="chat-input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(input)}
          placeholder={isLoading ? 'Agent is thinking...' : 'Type your message or question... (e.g., reason, insurance)'}
          disabled={isLoading}
        />
        <button onClick={() => handleSendMessage(input)} disabled={isLoading}>
          {isLoading ? '...' : 'Send'}
        </button>
      </div>
    );
  };

  return (
    <div className="chat-container">
      <div className="chat-header">HealthCare Plus - Scheduling Agent</div>
      <div className="chat-messages">
        {messages.map(renderMessage)}
        <div ref={chatEndRef} />
      </div>
      {renderInputArea()}
    </div>
  );
};

export default ChatInterface;