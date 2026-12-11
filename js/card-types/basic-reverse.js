// Kiểu thẻ "Cơ bản, hai chiều". `id` lưu trong `note.type`, KHÔNG BAO GIỜ đổi.
// Tên chiều ('forward', 'reverse') lưu trong `card.template`, cũng không đổi.
export default {
  id: 'basic-reverse',
  name: 'Cơ bản, hai chiều',
  fields: [
    { key: 'front', label: 'Mặt trước', required: true },
    { key: 'back', label: 'Mặt sau', required: true },
    { key: 'extra', label: 'Chú thích' },
  ],
  templates: ['forward', 'reverse'],
  question: (note, template) => (template === 'reverse' ? note.fields.back : note.fields.front),
  answer: (note, template) => ({
    main: template === 'reverse' ? note.fields.front : note.fields.back,
    extra: note.fields.extra ?? '',
  }),
};
