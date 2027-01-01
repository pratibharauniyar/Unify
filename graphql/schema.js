const crypto = require('crypto');
const mongoose = require('mongoose');
const {
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
  GraphQLInt,
  GraphQLID,
  GraphQLList,
  GraphQLNonNull,
  GraphQLEnumType,
  GraphQLInputObjectType,
  GraphQLError,
} = require('graphql');

const Notice = require('../models/Notice');
const Student = require('../models/Student');
const Booking = require('../models/Booking');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PassTypeEnum = new GraphQLEnumType({
  name: 'PassType',
  description: 'Available event pass tiers',
  values: {
    GENERAL: { value: 'GENERAL' },
    VOLUNTEER: { value: 'VOLUNTEER' },
    VIP: { value: 'VIP' },
  },
});

const NoticeType = new GraphQLObjectType({
  name: 'Notice',
  description: 'A college notice, club activity, or bookable event',
  fields: () => ({
    id: { type: GraphQLID, resolve: (parent) => parent._id.toString() },
    title: { type: GraphQLString },
    description: { type: GraphQLString },
    category: { type: GraphQLString },
    clubName: { type: GraphQLString },
    availableSeats: { type: GraphQLInt },
    date: {
      type: GraphQLString,
      resolve: (parent) => (parent.date ? new Date(parent.date).toISOString() : null),
    },
  }),
});

const StudentType = new GraphQLObjectType({
  name: 'Student',
  description: 'A registered college student',
  fields: () => ({
    id: { type: GraphQLID, resolve: (parent) => parent._id.toString() },
    name: { type: GraphQLString },
    email: { type: GraphQLString },
    age: { type: GraphQLInt },
    course: { type: GraphQLString },
    enrollmentDate: {
      type: GraphQLString,
      resolve: (parent) =>
        parent.enrollmentDate ? new Date(parent.enrollmentDate).toISOString() : null,
    },
    bookings: {
      type: new GraphQLList(BookingType),
      resolve: (parent) => Booking.find({ student: parent._id }).sort({ createdAt: -1 }),
    },
  }),
});

const BookingType = new GraphQLObjectType({
  name: 'Booking',
  description: 'An event pass booking linked to a notice and a student',
  fields: () => ({
    id: { type: GraphQLID, resolve: (parent) => parent._id.toString() },
    passId: { type: GraphQLString },
    passType: { type: PassTypeEnum },
    status: { type: GraphQLString },
    notice: {
      type: NoticeType,
      resolve: (parent) => {
        if (parent.notice && parent.notice.title) {
          return parent.notice;
        }
        return Notice.findById(parent.notice);
      },
    },
    student: {
      type: StudentType,
      resolve: (parent) => {
        if (parent.student && parent.student.name) {
          return parent.student;
        }
        return Student.findById(parent.student);
      },
    },
    createdAt: {
      type: GraphQLString,
      resolve: (parent) => (parent.createdAt ? new Date(parent.createdAt).toISOString() : null),
    },
  }),
});

const BookPassInputType = new GraphQLInputObjectType({
  name: 'BookPassInput',
  description: 'Input fields required to book an event pass',
  fields: {
    noticeId: { type: new GraphQLNonNull(GraphQLID) },
    studentId: { type: new GraphQLNonNull(GraphQLID) },
    passType: { type: PassTypeEnum, defaultValue: 'GENERAL' },
  },
});

const RootQuery = new GraphQLObjectType({
  name: 'RootQueryType',
  fields: {
    searchEvents: {
      type: new GraphQLList(NoticeType),
      description: 'Filter events by optional category and clubName and check live seat counts',
      args: {
        category: { type: GraphQLString },
        clubName: { type: GraphQLString },
      },
      resolve: async (_parent, args) => {
        const filter = {};
        if (args.category && args.category.trim()) {
          filter.category = new RegExp(`^${escapeRegex(args.category.trim())}$`, 'i');
        }
        if (args.clubName && args.clubName.trim()) {
          filter.clubName = new RegExp(escapeRegex(args.clubName.trim()), 'i');
        }
        return Notice.find(filter).sort({ date: 1 });
      },
    },
    bookingByPassId: {
      type: BookingType,
      description: 'Fetch booking, event, and student details by passId',
      args: {
        passId: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: async (_parent, args) => {
        return Booking.findOne({ passId: args.passId.trim() })
          .populate('notice')
          .populate('student');
      },
    },
  },
});

const Mutation = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    bookPass: {
      type: BookingType,
      description: 'Book an event pass if seats are available',
      args: {
        input: { type: new GraphQLNonNull(BookPassInputType) },
      },
      resolve: async (_parent, { input }) => {
        const { noticeId, studentId, passType } = input;

        if (!mongoose.Types.ObjectId.isValid(noticeId)) {
          throw new GraphQLError('Invalid noticeId format');
        }
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
          throw new GraphQLError('Invalid studentId format');
        }

        const student = await Student.findById(studentId);
        if (!student) {
          throw new GraphQLError('Student not found');
        }

        const existingNotice = await Notice.findById(noticeId);
        if (!existingNotice) {
          throw new GraphQLError('Event notice not found');
        }

        // Atomically decrement availableSeats only when at least 1 seat remains
        const updatedNotice = await Notice.findOneAndUpdate(
          { _id: noticeId, availableSeats: { $gt: 0 } },
          { $inc: { availableSeats: -1 } },
          { new: true }
        );

        if (!updatedNotice) {
          throw new GraphQLError(
            `Event "${existingNotice.title}" is sold out (0 seats available)`
          );
        }

        const passId = `PASS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

        try {
          const booking = await Booking.create({
            passId,
            notice: noticeId,
            student: studentId,
            passType: passType || 'GENERAL',
            status: 'CONFIRMED',
          });

          return booking;
        } catch (error) {
          // Restore seat count if creating the booking fails
          await Notice.findByIdAndUpdate(noticeId, { $inc: { availableSeats: 1 } });
          throw new GraphQLError(`Failed to create booking: ${error.message}`);
        }
      },
    },
    cancelPass: {
      type: BookingType,
      description: 'Cancel an existing pass booking and restore availableSeats',
      args: {
        passId: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: async (_parent, { passId }) => {
        const booking = await Booking.findOne({ passId: passId.trim() });
        if (!booking) {
          throw new GraphQLError(`Booking not found for passId: ${passId}`);
        }

        if (booking.status === 'CANCELLED') {
          throw new GraphQLError(`Booking ${passId} is already cancelled`);
        }

        booking.status = 'CANCELLED';
        await booking.save();

        await Notice.findByIdAndUpdate(booking.notice, { $inc: { availableSeats: 1 } });

        return booking;
      },
    },
  },
});

module.exports = new GraphQLSchema({
  query: RootQuery,
  mutation: Mutation,
});
