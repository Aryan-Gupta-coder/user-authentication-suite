import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

/**
 * User Model
 * Stores user account credentials, profile data, roles, and verification states.
 */
const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: true
  },
  role: {
    type: DataTypes.ENUM('USER', 'ADMIN'),
    defaultValue: 'USER',
    allowNull: false
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false
  },
  verificationToken: {
    type: DataTypes.STRING,
    allowNull: true
  },
  passwordResetToken: {
    type: DataTypes.STRING,
    allowNull: true
  },
  passwordResetExpires: {
    type: DataTypes.DATE,
    allowNull: true
  },
  magicLinkToken: {
    type: DataTypes.STRING,
    allowNull: true
  },
  magicLinkExpires: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  // Model settings
  tableName: 'users',
  // Hide sensitive attributes by default when converting to JSON
  defaultScope: {
    attributes: { exclude: ['password', 'verificationToken', 'passwordResetToken', 'passwordResetExpires', 'magicLinkToken', 'magicLinkExpires'] }
  },
  scopes: {
    // Scope including authentication-sensitive fields (like password)
    withPassword: {
      attributes: {}
    }
  }
});

export default User;
