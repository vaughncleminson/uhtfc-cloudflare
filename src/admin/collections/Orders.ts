import type { CollectionConfig } from 'payload'
import { FullName } from '../fields/FullName'
import { LineItems } from '../fields/LineItems'
import { UserRole } from '../fields/UserRole'

export const Orders: CollectionConfig = {
  slug: 'orders',
  // Sets the default order for the Admin UI list view
  defaultSort: '-createdAt',
  admin: {
    useAsTitle: 'firstName',
    defaultColumns: ['fullName', 'paymentStatus', 'createdAt'],
  },
  hooks: {},
  fields: [
    {
      type: 'number',
      name: 'userId',
      label: 'User ID',
      required: true,
    },
    {
      type: 'text',
      name: 'firstName',
      label: 'First Name',
      required: true,
    },
    {
      type: 'text',
      name: 'lastName',
      label: 'Last Name',
      required: true,
    },
    FullName,
    {
      type: 'email',
      name: 'email',
      label: 'Email',
      required: true,
    },
    UserRole,
    {
      type: 'select',
      name: 'paymentStatus',
      label: 'Payment Status',
      defaultValue: 'not-required',
      options: [
        {
          label: 'Not required',
          value: 'not-required',
        },
        {
          label: 'Payment Pending',
          value: 'payment-pending',
        },
        {
          label: 'Payment Received',
          value: 'payment-received',
        },
      ],
    },
    {
      type: 'json',
      name: 'products',
      label: 'Products',
      required: true,
    },
    {
      type: 'text',
      name: 'checkoutId',
      label: 'Checkout ID',
    },
    {
      name: 'createdAt',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    {
      type: 'number',
      name: 'totalAmount',
      defaultValue: 0,
    },
    LineItems,
  ],
}
