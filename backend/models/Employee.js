const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    status: { type: String, enum: ['present', 'absent', 'late', 'leave'], default: 'present' },
    checkIn: Date,
    checkOut: Date,
    notes: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false }
);

const payrollSchema = new mongoose.Schema(
  {
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    baseSalary: { type: Number, required: true, min: 0 },
    bonuses: { type: Number, default: 0, min: 0 },
    deductions: { type: Number, default: 0, min: 0 },
    netPay: { type: Number, required: true, min: 0 },
    generatedAt: { type: Date, default: Date.now },
    generatedBy: { type: mongoose.Schema.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const employeeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, index: true },
    phone: { type: String, trim: true },
    position: { type: String, trim: true, maxlength: 100 },
    department: { type: String, trim: true, maxlength: 100 },
    salary: { type: Number, min: 0, default: 0 },
    hireDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true, index: true },
    attendance: { type: [attendanceSchema], default: [] },
    payroll: { type: [payrollSchema], default: [] },
    createdBy: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

employeeSchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
