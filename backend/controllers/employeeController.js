const Employee = require('../models/Employee');

const getEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: employees.length, data: employees });
  } catch (err) {
    next(err);
  }
};

const getEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.status(200).json({ success: true, data: employee });
  } catch (err) {
    next(err);
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: employee });
  } catch (err) {
    next(err);
  }
};

const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.status(200).json({ success: true, data: employee });
  } catch (err) {
    next(err);
  }
};

const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.status(200).json({ success: true, message: 'Employee deleted', data: {} });
  } catch (err) {
    next(err);
  }
};

const getEmployeeAttendance = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.status(200).json({ success: true, data: employee.attendance || [] });
  } catch (err) {
    next(err);
  }
};

const recordAttendance = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const entry = {
      date: req.body.date ? new Date(req.body.date) : new Date(),
      status: req.body.status || 'present',
      checkIn: req.body.checkIn ? new Date(req.body.checkIn) : undefined,
      checkOut: req.body.checkOut ? new Date(req.body.checkOut) : undefined,
      notes: req.body.notes,
    };

    employee.attendance.unshift(entry);
    await employee.save();

    res.status(200).json({ success: true, data: employee.attendance });
  } catch (err) {
    next(err);
  }
};

const getEmployeePayroll = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });
    res.status(200).json({ success: true, data: employee.payroll || [] });
  } catch (err) {
    next(err);
  }
};

const generatePayroll = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const periodStart = new Date(req.body.periodStart);
    const periodEnd = new Date(req.body.periodEnd);

    if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid payroll period' });
    }

    const baseSalary = Number(req.body.baseSalary ?? employee.salary ?? 0);
    const bonuses = Number(req.body.bonuses || 0);
    const deductions = Number(req.body.deductions || 0);
    const netPay = Math.max(0, baseSalary + bonuses - deductions);

    employee.payroll.unshift({
      periodStart,
      periodEnd,
      baseSalary,
      bonuses,
      deductions,
      netPay,
      generatedBy: req.user.id,
      generatedAt: new Date(),
    });

    await employee.save();
    res.status(200).json({ success: true, data: employee.payroll[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeAttendance,
  recordAttendance,
  getEmployeePayroll,
  generatePayroll,
};
