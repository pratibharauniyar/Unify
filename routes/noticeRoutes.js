const express = require('express');
const {
  getAllNotices,
  getNoticeById,
  getNoticesByCategory,
  createNotice,
  updateNotice,
  deleteNotice,
} = require('../controllers/noticeController');

const router = express.Router();

router.use(express.json());

// Place /category/:category before /:id to avoid route ambiguity
router.get('/category/:category', getNoticesByCategory);
router.get('/', getAllNotices);
router.get('/:id', getNoticeById);
router.post('/', createNotice);
router.put('/:id', updateNotice);
router.delete('/:id', deleteNotice);

module.exports = router;
