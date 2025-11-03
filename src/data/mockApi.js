const availableSlots = [
  { id: 'S001', time: '2025-12-15T10:00:00', duration: 30, text: 'Mon, Dec 15 at 10:00 AM' },
  { id: 'S002', time: '2025-12-16T11:30:00', duration: 30, text: 'Tue, Dec 16 at 11:30 AM' },
  { id: 'S003', time: '2025-12-17T09:00:00', duration: 45, text: 'Wed, Dec 17 at 9:00 AM' }
];

const faqs = {
  'insurance': 'We accept most major insurance providers including Aetna, Cigna, and UnitedHealthcare. Please bring your card to the appointment.',
  'location': 'Our main clinic is located at 123 Health Ave, Suite 400. Parking is available on the street and in our garage.',
  'default': 'I am an agent for scheduling appointments. To book, tell me the reason for your visit. For other questions, try asking about insurance or location.'
};

/**
 * Simulates the backend LLM and Calendly integration response.
 */
export const getAgentResponse = async (message, state, patientDetails = {}) => {
  await new Promise(resolve => setTimeout(resolve, 800)); // Simulate API delay

  // Check for common FAQ keywords (Context Switching)
  if (message.toLowerCase().includes('insurance')) {
    return { type: 'FAQ', text: faqs['insurance'], nextState: state };
  } else if (message.toLowerCase().includes('location')) {
    return { type: 'FAQ', text: faqs['location'], nextState: state };
  }

  // Handle state transitions
  switch (state) {
    case 'GREETING':
      return { 
        type: 'TEXT', 
        text: "Welcome to HealthCare Plus Clinic! I can help you book an appointment. What is the **reason** for your visit?", 
        nextState: 'REASON' 
      };

    case 'REASON':
      // Mocking Edge Cases: No Slots & API Error
      if (message.toLowerCase().includes('no slots')) {
        return { 
          type: 'NO_SLOTS', 
          text: "I'm sorry, I couldn't find any available slots that match your request. Please try a different day or call the clinic at +1-555-123-4567.", 
          nextState: 'REASON' 
        };
      } else if (message.toLowerCase().includes('error')) {
        return { 
          type: 'API_ERROR', 
          text: "I apologize, but I encountered a temporary error while checking the schedule. Please try again or call the clinic.", 
          nextState: 'REASON' 
        };
      } else {
        // Phase 2: Slot Recommendation
        return { 
          type: 'SLOTS', 
          text: `Thank you. I found ${availableSlots.length} available slots for a ${message.length > 20 ? 'consultation' : message}:`, 
          slots: availableSlots, 
          nextState: 'SLOT_SELECTION' 
        };
      }
      
    case 'SLOT_SELECTION':
      // Move to Phase 3: Patient Form Request
      return { 
        type: 'FORM_REQUEST', 
        text: `Great choice! I have reserved the slot. Please provide your **full name, phone number, and email** to confirm the booking.`, 
        nextState: 'CONFIRMATION_DETAILS' 
      };

    case 'CONFIRMATION_DETAILS':
      // This case is handled by the frontend form submission
    case 'BOOKED':
    case 'FAQ':
    default:
      return { 
        type: 'TEXT', 
        text: "I'm waiting for your next instruction. You can select a slot, ask an FAQ, or say 'start over'.", 
        nextState: state 
      };
  }
};

/**
 * Simulates the final booking step after patient details are collected.
 */
export const finalizeBooking = async (bookingData) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  const confirmationCode = `HC-${Math.floor(Math.random() * 90000 + 10000)}`;
  return { 
    type: 'BOOKED', 
    confirmation: { ...bookingData, code: confirmationCode }, 
    nextState: 'BOOKED' 
  };
};