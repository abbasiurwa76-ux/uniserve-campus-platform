import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import dataSource from '../data-source';
import {
  User,
  Department,
  Facility,
  Complaint,
  Booking,
  MaintenanceRequest,
  PastPaper,
  TeacherReview,
  CampusEvent,
  EventRegistration,
  Announcement,
  LostFoundItem,
  TransportRequest,
} from '../entities';
import {
  UserRole,
  ComplaintStatus,
  Priority,
  BookingStatus,
  MaintenanceStatus,
  EventStatus,
  EventRegistrationStatus,
  PaymentStatus,
  ModerationStatus,
  VenueType,
  DepartmentCode,
  LostFoundCategory,
  LostFoundStatus,
  LostFoundType,
  TransportStatus,
  VehicleType,
} from '../../common/enums';

function barcode(): string {
  return `US-EVT-${randomBytes(4).toString('hex').toUpperCase()}`;
}

async function seed() {
  try {
    await dataSource.initialize();
    console.log('Data Source initialized for seeding');

    // Clear existing data (order respects FKs)
    try {
      await dataSource.query(`
        TRUNCATE TABLE
          lost_found_items,
          transport_requests,
          event_registrations,
          campus_events,
          teacher_reviews,
          past_papers,
          announcements,
          notifications,
          complaint_comments,
          complaint_status_history,
          attachments,
          audit_logs,
          refresh_tokens,
          complaints,
          bookings,
          maintenance_requests,
          facilities,
          users,
          departments
        CASCADE
      `);
    } catch {
      await dataSource.query(`
        TRUNCATE TABLE users, departments, facilities, complaints, bookings, maintenance_requests CASCADE
      `);
    }

    const hashedPassword = await bcrypt.hash('password123', 10);

    // Departments
    const departments = await dataSource.manager.save(Department, [
      {
        name: 'IT Department',
        code: DepartmentCode.IT,
        description: 'Information Technology Services',
        email: 'it@uniserve.edu',
        phone: '051-1234567',
      },
      {
        name: 'Maintenance',
        code: DepartmentCode.MAINTENANCE,
        description: 'Facility Maintenance and Repairs',
        email: 'maintenance@uniserve.edu',
        phone: '051-1234568',
      },
      {
        name: 'Administration',
        code: DepartmentCode.ADMINISTRATION,
        description: 'Administrative Services',
        email: 'admin@uniserve.edu',
        phone: '051-1234569',
      },
      {
        name: 'Transport',
        code: DepartmentCode.TRANSPORT,
        description: 'Campus Transportation',
        email: 'transport@uniserve.edu',
        phone: '051-1234570',
      },
      {
        name: 'Security',
        code: DepartmentCode.SECURITY,
        description: 'Campus Security Services',
        email: 'security@uniserve.edu',
        phone: '051-1234571',
      },
    ]);
    console.log(`Created ${departments.length} departments`);

    // EXACTLY: 1 ADMIN, 5 DEPARTMENT_OFFICER, 5 STUDENT
    const users: User[] = await dataSource.manager.save(User, [
      {
        name: 'Admin User',
        email: 'admin@uniserve.edu',
        password: hashedPassword,
        role: UserRole.ADMIN,
        isActive: true,
      },
      {
        name: 'Ali Khan',
        email: 'ali.khan@uniserve.edu',
        password: hashedPassword,
        role: UserRole.DEPARTMENT_OFFICER,
        departmentId: departments[0].id,
        isActive: true,
      },
      {
        name: 'Sara Ahmed',
        email: 'sara.ahmed@uniserve.edu',
        password: hashedPassword,
        role: UserRole.DEPARTMENT_OFFICER,
        departmentId: departments[1].id,
        isActive: true,
      },
      {
        name: 'Hassan Ali',
        email: 'hassan.ali@uniserve.edu',
        password: hashedPassword,
        role: UserRole.DEPARTMENT_OFFICER,
        departmentId: departments[2].id,
        isActive: true,
      },
      {
        name: 'Fatima Noor',
        email: 'fatima.noor@uniserve.edu',
        password: hashedPassword,
        role: UserRole.DEPARTMENT_OFFICER,
        departmentId: departments[3].id,
        isActive: true,
      },
      {
        name: 'Ahmed Raza',
        email: 'ahmed.raza@uniserve.edu',
        password: hashedPassword,
        role: UserRole.DEPARTMENT_OFFICER,
        departmentId: departments[4].id,
        isActive: true,
      },
      {
        name: 'Muhammad Farooq',
        email: 'muhammad.farooq@uniserve.edu',
        registrationId: '242751',
        password: hashedPassword,
        role: UserRole.STUDENT,
        isActive: true,
      },
      {
        name: 'Urwa Imran',
        email: 'urwa.imran@uniserve.edu',
        registrationId: '242703',
        password: hashedPassword,
        role: UserRole.STUDENT,
        isActive: true,
      },
      {
        name: 'Ayesha Malik',
        email: 'ayesha.malik@uniserve.edu',
        registrationId: '242500',
        password: hashedPassword,
        role: UserRole.STUDENT,
        isActive: true,
      },
      {
        name: 'Bilal Hussain',
        email: 'bilal.hussain@uniserve.edu',
        registrationId: '242501',
        password: hashedPassword,
        role: UserRole.STUDENT,
        isActive: true,
      },
      {
        name: 'Zainab Tariq',
        email: 'zainab.tariq@uniserve.edu',
        registrationId: '242502',
        password: hashedPassword,
        role: UserRole.STUDENT,
        isActive: true,
      },
      {
        name: 'Dr. Imran Qureshi',
        email: 'imran.qureshi@uniserve.edu',
        registrationId: 'FAC-1001',
        password: hashedPassword,
        role: UserRole.FACULTY,
        isActive: true,
      },
    ]);
    console.log(`Created ${users.length} users (1 admin, 5 officers, 5 students, 1 faculty)`);

    const admin = users[0];
    const officers = users.slice(1, 6);
    const students = users.slice(6, 11);
    const faculty = users[11];

    // Facilities
    const facilities = await dataSource.manager.save(Facility, [
      {
        name: 'Computer Lab 1',
        type: 'Lab',
        building: 'Block A',
        roomNumber: '101',
        capacity: 40,
        amenities: 'Computers, Projector, AC',
        isAvailable: true,
      },
      {
        name: 'Computer Lab 2',
        type: 'Lab',
        building: 'Block A',
        roomNumber: '102',
        capacity: 40,
        amenities: 'Computers, Projector, AC',
        isAvailable: true,
      },
      {
        name: 'Physics Lab',
        type: 'Lab',
        building: 'Block B',
        roomNumber: '201',
        capacity: 30,
        amenities: 'Lab Equipment, Safety Gear',
        isAvailable: true,
      },
      {
        name: 'Classroom 101',
        type: 'Classroom',
        building: 'Block A',
        roomNumber: '110',
        capacity: 60,
        amenities: 'Whiteboard, Projector',
        isAvailable: true,
      },
      {
        name: 'Classroom 201',
        type: 'Classroom',
        building: 'Block B',
        roomNumber: '210',
        capacity: 50,
        amenities: 'Whiteboard, Smart Board',
        isAvailable: true,
      },
      {
        name: 'Main Auditorium',
        type: 'Hall',
        building: 'Main Block',
        roomNumber: 'Ground',
        capacity: 500,
        amenities: 'Stage, Audio/Video, AC',
        isAvailable: true,
      },
      {
        name: 'Conference Hall',
        type: 'Hall',
        building: 'Admin Block',
        roomNumber: '1st Floor',
        capacity: 150,
        amenities: 'Conference Table, Projector',
        isAvailable: true,
      },
      {
        name: 'Multipurpose Hall',
        type: 'Hall',
        building: 'Block D',
        roomNumber: 'Ground',
        capacity: 300,
        amenities: 'Stage, Audio System',
        isAvailable: true,
      },
      {
        name: 'Basketball Court',
        type: 'Sports',
        building: 'Sports Complex',
        roomNumber: 'Outdoor',
        capacity: 100,
        amenities: 'Court, Seating',
        isAvailable: true,
      },
      {
        name: 'Main Library',
        type: 'Library',
        building: 'Library Block',
        roomNumber: 'All Floors',
        capacity: 200,
        amenities: 'Books, Computers, Study Areas',
        isAvailable: true,
      },
      {
        name: 'Meeting Room A',
        type: 'Meeting',
        building: 'Admin Block',
        roomNumber: '201',
        capacity: 15,
        amenities: 'Conference Table, Projector',
        isAvailable: true,
      },
      {
        name: 'Student Common Room',
        type: 'Common',
        building: 'Block C',
        roomNumber: 'Ground',
        capacity: 50,
        amenities: 'Seating, TV, Vending Machines',
        isAvailable: true,
      },
    ]);
    console.log(`Created ${facilities.length} facilities`);

    // Announcements (admin only)
    const announcements = await dataSource.manager.save(Announcement, [
      {
        title: 'Welcome to Spring 2026 Semester',
        content:
          'Classes begin next Monday. Please check your timetables on the student portal and renew library cards.',
        createdById: admin.id,
        isActive: true,
      },
      {
        title: 'Campus WiFi Maintenance Window',
        content:
          'IT will perform scheduled maintenance on Saturday 2am–5am. Expect brief connectivity interruptions.',
        createdById: admin.id,
        targetRole: UserRole.STUDENT,
        isActive: true,
      },
      {
        title: 'Officer Briefing — Safety Protocols',
        content:
          'All department officers must review updated campus safety protocols before Friday.',
        createdById: admin.id,
        targetRole: UserRole.DEPARTMENT_OFFICER,
        isActive: true,
      },
      {
        title: 'Air University Career Fair Reminder',
        content:
          'Bring your CVs and student IDs. Dress code: business casual. Registration closes 48 hours before the event.',
        createdById: admin.id,
        isActive: true,
      },
    ]);
    console.log(`Created ${announcements.length} announcements`);

    // Complaints (~20)
    const complaintTitles = [
      'WiFi not working in Lab',
      'Broken chair in classroom',
      'Projector malfunction',
      'AC not cooling properly',
      'Computer screen flickering',
      'Printer not responding',
      'Whiteboard markers needed',
      'Door lock broken',
      'Water cooler empty',
      'Lights not working',
    ];
    const statuses = [
      ComplaintStatus.SUBMITTED,
      ComplaintStatus.ASSIGNED,
      ComplaintStatus.IN_PROGRESS,
      ComplaintStatus.RESOLVED,
      ComplaintStatus.CLOSED,
    ];
    const priorities = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];

    const complaints: Partial<Complaint>[] = [];
    for (let i = 0; i < 20; i++) {
      const daysAgo = Math.floor(Math.random() * 45);
      const status = statuses[i % statuses.length];
      const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      const done = status === ComplaintStatus.RESOLVED || status === ComplaintStatus.CLOSED;
      complaints.push({
        title: `${complaintTitles[i % complaintTitles.length]} #${i + 1}`,
        description: `Detailed description of campus issue #${i + 1}. Reported via UniServe.`,
        status,
        priority: priorities[i % priorities.length],
        submittedById: students[i % students.length].id,
        departmentId: departments[i % departments.length].id,
        predictedDepartment: departments[i % departments.length].name,
        aiConfidence: 0.7 + Math.random() * 0.25,
        // Officer i belongs to department i, so assignments stay in-department.
        assignedToId:
          status === ComplaintStatus.SUBMITTED ? null : officers[i % officers.length].id,
        resolvedAt: done ? new Date(createdAt.getTime() + (6 + (i % 5) * 10) * 3_600_000) : null,
        studentRating: status === ComplaintStatus.CLOSED ? 3 + (i % 3) : null,
        createdAt,
      });
    }
    await dataSource.manager.save(Complaint, complaints);
    console.log(`Created ${complaints.length} complaints`);

    // Bookings (mix pending/approved)
    const bookings: Partial<Booking>[] = [];
    for (let i = 0; i < 12; i++) {
      const startDate = new Date(Date.now() + (i - 4) * 24 * 60 * 60 * 1000);
      startDate.setHours(9 + (i % 6), 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setHours(startDate.getHours() + 2);

      bookings.push({
        userId: students[i % students.length].id,
        facilityId: facilities[i % facilities.length].id,
        startTime: startDate,
        endTime: endDate,
        purpose: `Study group / event booking #${i + 1}`,
        status: i < 7 ? BookingStatus.APPROVED : BookingStatus.PENDING,
      });
    }
    await dataSource.manager.save(Booking, bookings);
    console.log(`Created ${bookings.length} bookings`);

    // Maintenance (mix moderation + workflow status)
    const maintenanceRequests = await dataSource.manager.save(MaintenanceRequest, [
      {
        title: 'Flickering lights in Lab 1',
        description: 'Several ceiling lights flicker during evening labs.',
        status: MaintenanceStatus.REPORTED,
        priority: Priority.MEDIUM,
        facilityId: facilities[0].id,
        requesterId: students[0].id,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        aiSpamScore: 0.05,
        aiReviewNote: 'Seed approved',
      },
      {
        title: 'AC unit loud in Classroom 101',
        description: 'Air conditioner makes grinding noise and cools poorly.',
        status: MaintenanceStatus.ASSIGNED,
        priority: Priority.HIGH,
        facilityId: facilities[3].id,
        requesterId: students[1].id,
        assignedToId: officers[1].id,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        aiSpamScore: 0.08,
        aiReviewNote: 'Seed approved',
      },
      {
        title: 'Broken projector mount',
        description: 'Projector mount is loose in Conference Hall.',
        status: MaintenanceStatus.IN_PROGRESS,
        priority: Priority.HIGH,
        facilityId: facilities[6].id,
        requesterId: students[2].id,
        assignedToId: officers[1].id,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'Pending: Water leak near Library',
        description: 'Small water leak near the entrance mat needs inspection.',
        status: MaintenanceStatus.REPORTED,
        priority: Priority.MEDIUM,
        facilityId: facilities[9].id,
        requesterId: students[3].id,
        moderationStatus: ModerationStatus.APPROVED, // AI found nothing wrong, so it went live
        aiSpamScore: 0.12,
        aiReviewNote: 'No spam signals detected',
      },
      {
        title: 'FREE MONEY click here for crypto prize',
        description: 'Visit http://spam.example and http://bit.ly/win now VIAGRA',
        status: MaintenanceStatus.REPORTED,
        priority: Priority.LOW,
        facilityId: facilities[11].id,
        requesterId: students[4].id,
        moderationStatus: ModerationStatus.SPAM,
        aiSpamScore: 0.95,
        aiReviewNote: 'Flagged as spam (free money, click here, crypto, viagra, multiple_urls)',
      },
      {
        title: 'Door hinge squeak Common Room',
        description: 'Entrance door hinge needs oiling; loud squeak.',
        status: MaintenanceStatus.COMPLETED,
        priority: Priority.LOW,
        facilityId: facilities[11].id,
        requesterId: students[0].id,
        assignedToId: officers[1].id,
        completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
    ]);
    console.log(`Created ${maintenanceRequests.length} maintenance requests`);

    // Past papers: 6+ approved CS + 2 pending + 1 spam
    const pastPapers = await dataSource.manager.save(PastPaper, [
      {
        title: 'CS101 Introduction to Programming Midterm',
        courseCode: 'CS101',
        courseName: 'Introduction to Programming',
        semester: 'Fall',
        year: 2024,
        departmentId: departments[0].id,
        uploadedById: officers[0].id,
        description: 'Covers variables, loops, functions, and basic algorithms.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        aiSpamScore: 0.02,
        aiReviewNote: 'Seed approved',
      },
      {
        title: 'CS201 Object-Oriented Programming Final',
        courseCode: 'CS201',
        courseName: 'Object-Oriented Programming',
        semester: 'Spring',
        year: 2025,
        departmentId: departments[0].id,
        uploadedById: officers[0].id,
        description: 'Inheritance, polymorphism, and design patterns.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'CS301 Data Structures Midterm Spring 2025',
        courseCode: 'CS301',
        courseName: 'Data Structures',
        semester: 'Spring',
        year: 2025,
        departmentId: departments[0].id,
        fileUrl: 'https://storage.uniserve.edu/papers/cs301-mid-2025.pdf',
        uploadedById: officers[3].id,
        description: 'Trees, graphs, hashing, and complexity analysis.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'CS401 Operating Systems Final Fall 2024',
        courseCode: 'CS401',
        courseName: 'Operating Systems',
        semester: 'Fall',
        year: 2024,
        departmentId: departments[0].id,
        uploadedById: officers[0].id,
        description: 'Processes, scheduling, memory management, and concurrency.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'CS421 Database Systems Quiz Pack',
        courseCode: 'CS421',
        courseName: 'Database Systems',
        semester: 'Spring',
        year: 2025,
        departmentId: departments[0].id,
        uploadedById: officers[3].id,
        description: 'SQL, normalization, indexing, and transactions.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'CS450 Computer Networks Midterm',
        courseCode: 'CS450',
        courseName: 'Computer Networks',
        semester: 'Fall',
        year: 2025,
        departmentId: departments[0].id,
        uploadedById: officers[0].id,
        description: 'OSI model, TCP/IP, routing, and network security basics.',
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'CS301 Practice Set — Pending Review',
        courseCode: 'CS301',
        courseName: 'Data Structures',
        semester: 'Spring',
        year: 2026,
        departmentId: departments[0].id,
        uploadedById: students[0].id,
        description: 'Student-uploaded practice questions awaiting admin approval.',
        moderationStatus: ModerationStatus.PENDING,
        aiSpamScore: null,
        aiReviewNote: null,
      },
      {
        title: 'CS401 Lab Manual Draft',
        courseCode: 'CS401',
        courseName: 'Operating Systems',
        semester: 'Spring',
        year: 2026,
        departmentId: departments[0].id,
        uploadedById: students[1].id,
        description: 'Draft lab exercises; AI approved, awaiting final admin approve.',
        moderationStatus: ModerationStatus.APPROVED, // AI found nothing wrong, so it went live
        aiSpamScore: 0.1,
        aiReviewNote: 'No spam signals detected',
      },
      {
        title: 'CLICK HERE FREE MONEY CRYPTO NOTES!!!!!',
        courseCode: 'CS999',
        courseName: 'Spam Course',
        semester: 'Fall',
        year: 2026,
        uploadedById: students[4].id,
        description: 'Buy viagra and get free money http://spam1.example http://spam2.example',
        moderationStatus: ModerationStatus.SPAM,
        aiSpamScore: 0.98,
        aiReviewNote:
          'Flagged as spam (free money, click here, crypto, viagra, multiple_urls, excessive_caps)',
      },
    ]);
    console.log(`Created ${pastPapers.length} past papers`);

    // Teacher reviews (mix)
    const teacherReviews = await dataSource.manager.save(TeacherReview, [
      {
        teacherName: 'Dr. Sana Iqbal',
        department: 'Computer Science',
        courseCode: 'CS301',
        rating: 5,
        comment: 'Excellent teaching style and very approachable during office hours.',
        studentId: students[0].id,
        isAnonymous: true,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        aiSpamScore: 0.04,
        aiReviewNote: 'Seed approved',
      },
      {
        teacherName: 'Dr. Sana Iqbal',
        department: 'Computer Science',
        courseCode: 'CS301',
        rating: 4,
        comment: 'Clear lectures, tough but fair exams.',
        studentId: students[1].id,
        isAnonymous: true,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        teacherName: 'Prof. Imran Shah',
        department: 'Computer Science',
        courseCode: 'CS401',
        rating: 5,
        comment: 'Great real-world examples in OS concepts.',
        studentId: students[2].id,
        isAnonymous: false,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        teacherName: 'Prof. Imran Shah',
        department: 'Computer Science',
        courseCode: 'CS401',
        rating: 3,
        comment: 'Good content but pace is a bit fast for beginners.',
        studentId: students[3].id,
        isAnonymous: true,
        moderationStatus: ModerationStatus.APPROVED, // AI found nothing wrong, so it went live
        aiSpamScore: 0.09,
        aiReviewNote: 'No spam signals detected',
      },
      {
        teacherName: 'Dr. Nadia Khan',
        department: 'Computer Science',
        courseCode: 'CS421',
        rating: 5,
        comment: 'Helpful feedback on database projects every week.',
        studentId: students[4].id,
        isAnonymous: true,
        moderationStatus: ModerationStatus.PENDING,
      },
      {
        teacherName: 'Spam Professor',
        department: 'Marketing',
        rating: 1,
        comment: 'CLICK HERE for free money and crypto giveaway VIAGRA!!!',
        studentId: students[4].id,
        isAnonymous: true,
        moderationStatus: ModerationStatus.SPAM,
        aiSpamScore: 0.92,
        aiReviewNote: 'Flagged as spam (free money, click here, crypto, viagra, excessive_caps)',
      },
    ]);
    console.log(`Created ${teacherReviews.length} teacher reviews`);

    // Events: mix free + paid (Air University campus + Islamabad city)
    const events = (await dataSource.manager.save(CampusEvent, [
      {
        title: 'Air University Tech Career Fair 2026',
        description:
          'Meet recruiters from top tech companies across Pakistan. Bring your CV and student ID.',
        location: 'Main Auditorium, Air University',
        city: 'Islamabad',
        venueType: VenueType.UNIVERSITY,
        startTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000),
        capacity: 300,
        isPaid: false,
        feeAmount: 0,
        raastMerchantId: null,
        createdById: admin.id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'AU Hackathon — Code for Campus',
        description:
          '24-hour student hackathon focused on campus services and sustainability. Registration fee covers meals and swag.',
        location: 'Computer Lab 1 & Lab 2',
        city: 'Islamabad',
        venueType: VenueType.UNIVERSITY,
        startTime: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000),
        capacity: 80,
        isPaid: true,
        feeAmount: 500,
        raastMerchantId: 'UNISERVE-RAAST-001',
        createdById: officers[0].id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'Faisal Mosque Cultural Night',
        description:
          'Evening of poetry, music, and cultural stalls near Faisal Mosque — open to AU students.',
        location: 'Faisal Mosque Grounds',
        city: 'Islamabad',
        venueType: VenueType.CITY,
        startTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
        capacity: 200,
        isPaid: false,
        feeAmount: 0,
        raastMerchantId: null,
        createdById: admin.id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'Islamabad Startup Meetup @ NSTP',
        description:
          'Network with founders and investors at the National Science & Technology Park.',
        location: 'NSTP, NUST',
        city: 'Islamabad',
        venueType: VenueType.CITY,
        startTime: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 120,
        isPaid: false,
        feeAmount: 0,
        raastMerchantId: null,
        createdById: officers[2].id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'AU Orientation Welcome Day',
        description: 'Welcome session for new students with campus tours.',
        location: 'Multipurpose Hall',
        city: 'Islamabad',
        venueType: VenueType.UNIVERSITY,
        startTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
        capacity: 400,
        isPaid: false,
        feeAmount: 0,
        raastMerchantId: null,
        createdById: admin.id,
        status: EventStatus.COMPLETED,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
      {
        title: 'Centaurus Food Festival Meetup',
        description: 'Casual student meetup at Centaurus Mall food court — RSVP required.',
        location: 'Centaurus Mall',
        city: 'Islamabad',
        venueType: VenueType.CITY,
        startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 50,
        isPaid: false,
        feeAmount: 0,
        raastMerchantId: null,
        createdById: students[0].id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED, // AI found nothing wrong, so it went live
        aiSpamScore: 0.11,
        aiReviewNote: 'No spam signals detected',
      },
      {
        title: 'AI Workshop Series — ML Basics',
        description:
          'Hands-on workshop covering ML fundamentals and campus AI tools. Materials fee via Raast.',
        location: 'Seminar Room / Computer Lab 1',
        city: 'Islamabad',
        venueType: VenueType.UNIVERSITY,
        startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        endTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
        capacity: 40,
        isPaid: true,
        feeAmount: 200,
        raastMerchantId: 'UNISERVE-RAAST-001',
        createdById: officers[0].id,
        status: EventStatus.UPCOMING,
        moderationStatus: ModerationStatus.APPROVED,
        reviewedById: admin.id,
        reviewedAt: new Date(),
      },
    ])) as CampusEvent[];
    console.log(`Created ${events.length} campus events`);

    const eventRegistrations = await dataSource.manager.save(EventRegistration, [
      {
        eventId: events[0].id,
        userId: students[0].id,
        status: EventRegistrationStatus.REGISTERED,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
        barcode: barcode(),
      },
      {
        eventId: events[0].id,
        userId: students[1].id,
        status: EventRegistrationStatus.REGISTERED,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
        barcode: barcode(),
      },
      // Paid hackathon — confirmed after payment approval
      {
        eventId: events[1].id,
        userId: students[0].id,
        status: EventRegistrationStatus.REGISTERED,
        paymentStatus: PaymentStatus.PAID,
        raastReference: 'RAAST-SEED-HACK-001',
        paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        amountPaid: 500,
        approvedById: admin.id,
        approvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        barcode: barcode(),
      },
      // Paid hackathon — awaiting admin approval (demo)
      {
        eventId: events[1].id,
        userId: students[1].id,
        status: EventRegistrationStatus.AWAITING_APPROVAL,
        paymentStatus: PaymentStatus.PAID,
        raastReference: 'RAAST-SEED-HACK-002',
        paidAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        amountPaid: 500,
        barcode: barcode(),
      },
      {
        eventId: events[2].id,
        userId: students[2].id,
        status: EventRegistrationStatus.REGISTERED,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
        barcode: barcode(),
      },
      {
        eventId: events[3].id,
        userId: students[1].id,
        status: EventRegistrationStatus.REGISTERED,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
        barcode: barcode(),
      },
      // Paid workshop — awaiting admin approval (demo)
      {
        eventId: events[6].id,
        userId: students[2].id,
        status: EventRegistrationStatus.AWAITING_APPROVAL,
        paymentStatus: PaymentStatus.PAID,
        raastReference: 'RAAST-SEED-WS-001',
        paidAt: new Date(Date.now() - 60 * 60 * 1000),
        amountPaid: 200,
        barcode: barcode(),
      },
      // Paid workshop — still payment pending
      {
        eventId: events[6].id,
        userId: students[3].id,
        status: EventRegistrationStatus.PAYMENT_PENDING,
        paymentStatus: PaymentStatus.PENDING,
        barcode: barcode(),
      },
      {
        eventId: events[6].id,
        userId: students[4]?.id ?? students[0].id,
        status: EventRegistrationStatus.WAITLISTED,
        paymentStatus: PaymentStatus.NOT_REQUIRED,
        barcode: barcode(),
      },
    ]);
    console.log(`Created ${eventRegistrations.length} event registrations`);

    // Lost & Found board
    const today = new Date();
    const daysAgoDate = (d: number) =>
      new Date(today.getTime() - d * 86_400_000).toISOString().slice(0, 10);
    const lostFound = await dataSource.manager.save(LostFoundItem, [
      {
        type: LostFoundType.LOST,
        title: 'Black HP laptop charger',
        description: 'Left it plugged in at a table near the window on the second floor.',
        category: LostFoundCategory.ELECTRONICS,
        location: 'Main Library, 2nd floor',
        occurredOn: daysAgoDate(1),
        reportedById: students[0].id,
        status: LostFoundStatus.OPEN,
      },
      {
        type: LostFoundType.FOUND,
        title: 'Student ID card',
        description:
          'Found a student ID card on the ground outside the cafeteria. Handed to Security.',
        category: LostFoundCategory.ID_CARD,
        location: 'Cafeteria entrance',
        occurredOn: daysAgoDate(2),
        reportedById: officers[4].id,
        status: LostFoundStatus.OPEN,
      },
      {
        type: LostFoundType.FOUND,
        title: 'Blue water bottle (Milton)',
        description:
          'Steel water bottle with a few stickers, found in Classroom 201 after the morning lecture.',
        category: LostFoundCategory.OTHER,
        location: 'Classroom 201',
        occurredOn: daysAgoDate(3),
        reportedById: students[2].id,
        status: LostFoundStatus.CLAIMED,
        claimedById: students[1].id,
        claimMessage:
          'It is mine, it has a NASA sticker and my initials U.I. scratched on the bottom.',
        claimedAt: new Date(today.getTime() - 86_400_000),
      },
      {
        type: LostFoundType.LOST,
        title: 'Set of keys with red keychain',
        description:
          'Three keys on a red Air University keychain, lost somewhere between the parking and Block B.',
        category: LostFoundCategory.KEYS,
        location: 'Parking to Block B',
        occurredOn: daysAgoDate(6),
        reportedById: students[3].id,
        status: LostFoundStatus.RETURNED,
        resolvedById: officers[4].id,
        resolvedAt: new Date(today.getTime() - 3 * 86_400_000),
      },
    ]);
    console.log(`Created ${lostFound.length} lost & found items`);

    // Transport requests
    const at = (days: number, hour: number) => {
      const d = new Date(today.getTime() + days * 86_400_000);
      d.setHours(hour, 0, 0, 0);
      return d;
    };
    const transport = await dataSource.manager.save(TransportRequest, [
      {
        requesterId: faculty.id,
        vehicleType: VehicleType.COASTER,
        pickupLocation: 'Main Gate, Air University',
        destination: 'NUST H-12 (inter-university robotics competition)',
        departureTime: at(5, 8),
        returnTime: at(5, 18),
        passengers: 22,
        purpose: 'Taking the robotics team and mentors to the competition.',
        status: TransportStatus.PENDING,
      },
      {
        requesterId: students[0].id,
        vehicleType: VehicleType.VAN,
        pickupLocation: 'Hostel Block A',
        destination: 'Pakistan Museum of Natural History',
        departureTime: at(8, 9),
        returnTime: at(8, 14),
        passengers: 10,
        purpose: 'Environmental science society field visit.',
        status: TransportStatus.APPROVED,
        vehicleNumber: 'RIA-2231',
        driverName: 'Imtiaz Ahmed',
        driverPhone: '0300-5556677',
        officerNotes: 'Report at Gate 2 by 8:45.',
        handledById: officers[3].id,
      },
      {
        requesterId: students[1].id,
        vehicleType: VehicleType.CAR,
        pickupLocation: 'Admin Block',
        destination: 'Islamabad Airport',
        departureTime: at(3, 6),
        passengers: 2,
        purpose: 'Pickup of guest speaker for the tech talk.',
        status: TransportStatus.REJECTED,
        officerNotes: 'Guest transport is arranged by Administration directly.',
        handledById: officers[3].id,
      },
    ]);
    console.log(`Created ${transport.length} transport requests`);

    console.log('\n✅ Seeding completed successfully!');
    console.log('\nTest Credentials (password for all: password123)');
    console.log('Admin:    admin@uniserve.edu');
    console.log('Officers: ali.khan@uniserve.edu, sara.ahmed@uniserve.edu,');
    console.log('          hassan.ali@uniserve.edu, fatima.noor@uniserve.edu,');
    console.log('          ahmed.raza@uniserve.edu');
    console.log('Students: muhammad.farooq@uniserve.edu (242751),');
    console.log('          urwa.imran@uniserve.edu (242703),');
    console.log('          ayesha.malik@uniserve.edu, bilal.hussain@uniserve.edu,');
    console.log('          zainab.tariq@uniserve.edu');
    console.log('Faculty:  imran.qureshi@uniserve.edu');

    await dataSource.destroy();
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

seed();
