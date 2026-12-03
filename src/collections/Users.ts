import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: { useAsTitle: 'name', group: 'NOURIVA' },
  access: {
    admin: () => false,
    create: () => true,
    read: ({ req }) =>
      req.user?.collection === 'users'
        ? { id: { equals: req.user.id } }
        : req.user?.collection === 'admins',
    update: ({ req }) =>
      req.user?.collection === 'users' ? { id: { equals: req.user.id } } : false,
    delete: () => false,
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'donor',
      options: ['donor', 'ngo', 'volunteer'],
      access: { update: () => false },
    },
  ],
}
