// Kiểu thẻ "Cơ bản" (một chiều). `id` lưu trong `note.type`, KHÔNG BAO GIỜ đổi.
export default {
  id: 'basic',
  name: 'Cơ bản',
  fields: [
    { key: 'front', label: 'Mặt trước', required: true },
    { key: 'back', label: 'Mặt sau', required: true },
    { key: 'extra', label: 'Chú thích' },
  ],
  templates: ['forward'],
  question: (note) => note.fields.front,
  answer: (note) => ({ main: note.fields.back, extra: note.fields.extra ?? '' }),
};
