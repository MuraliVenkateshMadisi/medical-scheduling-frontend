import React from 'react';
import '../styles/Chat.css';

const AppointmentConfirmation = ({ confirmation }) => {
  return (
    <div className="confirmation-card agent-message">
      <h3 className="confirmation-title">✅ Appointment Confirmed!</h3>
      <p>Thank you, **{confirmation.name}**.</p>
      <div className="confirmation-details">
        <p><strong>Confirmation Code:</strong> <span className="confirmation-code">{confirmation.code}</span></p>
        <p><strong>Appointment Time:</strong> {new Date(confirmation.time).toLocaleString()}</p>
        <p><strong>Reason for Visit:</strong> {confirmation.reason}</p>
        <p><strong>We have sent a reminder to:</strong> {confirmation.email}</p>
      </div>
      <p className="confirmation-footer">We look forward to seeing you at HealthCare Plus Clinic!</p>
    </div>
  );
};

export default AppointmentConfirmation;