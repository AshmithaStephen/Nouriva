import type { CollectionConfig } from 'payload'

export const Donations: CollectionConfig = {
  slug: 'donations',
  admin: { useAsTitle: 'foodName', group: 'NOURIVA' },
  access: {
    create: ({ req }) => req.user?.collection === 'users' && req.user.role === 'donor',
    read: ({ req }) =>
      req.user?.collection === 'users'
        ? { donor: { equals: req.user.id } }
        : req.user?.collection === 'admins',
    update: ({ req }) => req.user?.collection === 'admins',
    delete: ({ req }) => req.user?.collection === 'admins',
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (data && operation === 'create' && req.user?.collection === 'users')
          data.donor = req.user.id
        if (
          data?.pickupDeadline &&
          data?.preparedAt &&
          new Date(data.pickupDeadline) <= new Date(data.preparedAt)
        )
          throw new Error('Pickup must be after preparation.')
        return data
      },
    ],
  },
  fields: [
    { name: 'foodName', type: 'text', required: true, maxLength: 150 },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: ['Produce', 'Prepared meals', 'Bakery', 'Pantry', 'Dairy'],
    },
    { name: 'quantity', type: 'number', required: true, min: 1, max: 10000 },
    { name: 'preparedAt', type: 'date', required: true },
    {
      name: 'pickupDeadline',
      type: 'date',
      required: true,
      validate: (value) =>
        value && new Date(value) > new Date() ? true : 'Choose a future pickup deadline.',
    },
    {
      name: 'storage',
      type: 'select',
      required: true,
      options: ['Ambient', 'Refrigerated', 'Frozen', 'Hot-held'],
    },
    { name: 'location', type: 'text', required: true, maxLength: 300 },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    {
      name: 'donor',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'submitted',
      options: ['submitted', 'matched', 'collected', 'delivered'],
      access: { create: () => false, update: ({ req }) => req.user?.collection === 'admins' },
    },
  ],
}
