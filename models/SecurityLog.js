import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const SecurityLog = sequelize.define('SecurityLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  action: {
    type: DataTypes.STRING,
    allowNull: false
  },
  ipAddress: {
    type: DataTypes.STRING,
    defaultValue: '127.0.0.1'
  },
  userAgent: {
    type: DataTypes.STRING,
    defaultValue: 'Unknown Device'
  }
}, {
  tableName: 'security_logs',
  timestamps: true,
  updatedAt: false // Only createdAt is needed for logs
});

export default SecurityLog;
