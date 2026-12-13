import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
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
} from '../entities';
import {
  UserRole,
  ComplaintStatus,
  Priority,
  BookingStatus,
  MaintenanceStatus,
  EventStatus,
  EventRegistrationStatus,
} from '../../common/enums';

async function seed() {
  try {
    await dataSource.initialize();
    console.log('Data Source initialized for seeding');

    // Clear existing data (new campus module tables may not exist pre-migration)
    try {
      await dataSource.query(`
        TRUNCATE TABLE event_registrations, campus_events, teacher_reviews, past_papers CASCADE
      `);
    } catch {
      // Tables not created yet — run migrations first for full seed coverage
    }
    await dataSource.query(`
      TRUNCATE TABLE users, departments, facilities, complaints, bookings, maintenance_requests CASCADE
    `);

    const hashedPassword = await bcrypt.hash('password123', 10);

    // Create Departments
    const departments = await dataSource.manager.save(Department, [
      { name: 'IT Department', description: 'Information Technology Services', email: 'it@uniserve.edu', phone: '051-1234567' },
      { name: 'Maintenance', description: 'Facility Maintenance and Repairs', email: 'maintenance@uniserve.edu', phone: '051-1234568' },
      { name: 'Administration', description: 'Administrative Services', email: 'admin@uniserve.edu', phone: '051-1234569' },
      { name: 'Transport', description: 'Campus Transportation', email: 'transport@uniserve.edu', phone: '051-1234570' },
      { name: 'Security', description: 'Campus Security Services', email: 'security@uniserve.edu', phone: '051-1234571' },
    ]);
    console.log(`Created ${departments.length} departments`);

    // Create Users (15+ users across all roles)
    const users: User[] = await dataSource.manager.save(User, [
      // Admin
      { name: 'Admin User', email: 'admin@uniserve.edu', password: hashedPassword, role: UserRole.ADMIN, isActive: true },
      // IT Department Officers
      { name: 'Ali Khan', email: 'ali.khan@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[0].id, isActive: true },
      { name: 'Sara Ahmed', email: 'sara.ahmed@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[0].id, isActive: true },
      // Maintenance Officers
      { name: 'Hassan Ali', email: 'hassan.ali@uniserve.edu', password: hashedPassword, role: UserRole.DEPARTMENT_OFFICER, departmentId: departments[1].id, isActive: true },
      // Faculty
      { name: 'Dr. Fatima Noor', email: 'fatima.noor@uniserve.edu', password: hashedPassword, role: UserRole.FACULTY, isActive: true },
      { name: 'Prof. Ahmed Raza', email: 'ahmed.raza@uniserve.edu', password: hashedPassword, role: UserRole.FACULTY, isActive: true },
      // Students
      { name: 'Muhammad Farooq', email: 'muhammad.farooq@uniserve.edu', registrationId: '242751', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Urwa Imran', email: 'urwa.imran@uniserve.edu', registrationId: '242703', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Ayesha Malik', email: 'ayesha.malik@uniserve.edu', registrationId: '242500', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Bilal Hussain', email: 'bilal.hussain@uniserve.edu', registrationId: '242501', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Zainab Tariq', email: 'zainab.tariq@uniserve.edu', registrationId: '242502', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Omar Farooq', email: 'omar.farooq@uniserve.edu', registrationId: '242503', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Hina Aslam', email: 'hina.aslam@uniserve.edu', registrationId: '242504', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Kamran Yousaf', email: 'kamran.yousaf@uniserve.edu', registrationId: '242505', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
      { name: 'Maryam Siddique', email: 'maryam.siddique@uniserve.edu', registrationId: '242506', password: hashedPassword, role: UserRole.STUDENT, isActive: true },
    ]);
    console.log(`Created ${users.length} users`);

    // Create Facilities (20+)
    const facilities = await dataSource.manager.save(Facility, [
      // Labs
      { name: 'Computer Lab 1', type: 'Lab', building: 'Block A', roomNumber: '101', capacity: 40, amenities: 'Computers, Projector, AC', isAvailable: true },
      { name: 'Computer Lab 2', type: 'Lab', building: 'Block A', roomNumber: '102', capacity: 40, amenities: 'Computers, Projector, AC', isAvailable: true },
      { name: 'Physics Lab', type: 'Lab', building: 'Block B', roomNumber: '201', capacity: 30, amenities: 'Lab Equipment, Safety Gear', isAvailable: true },
      { name: 'Chemistry Lab', type: 'Lab', building: 'Block B', roomNumber: '202', capacity: 30, amenities: 'Lab Equipment, Safety Gear', isAvailable: true },
      { name: 'Electronics Lab', type: 'Lab', building: 'Block C', roomNumber: '301', capacity: 25, amenities: 'Workbenches, Tools, Equipment', isAvailable: true },
      // Classrooms
      { name: 'Classroom 101', type: 'Classroom', building: 'Block A', roomNumber: '110', capacity: 60, amenities: 'Whiteboard, Projector', isAvailable: true },
      { name: 'Classroom 102', type: 'Classroom', building: 'Block A', roomNumber: '111', capacity: 60, amenities: 'Whiteboard, Projector', isAvailable: true },
      { name: 'Classroom 201', type: 'Classroom', building: 'Block B', roomNumber: '210', capacity: 50, amenities: 'Whiteboard, Smart Board', isAvailable: true },
      { name: 'Classroom 202', type: 'Classroom', building: 'Block B', roomNumber: '211', capacity: 50, amenities: 'Whiteboard, Smart Board', isAvailable: true },
      { name: 'Seminar Room 1', type: 'Seminar', building: 'Block C', roomNumber: '310', capacity: 80, amenities: 'Audio System, Projector, AC', isAvailable: true },
      // Halls
      { name: 'Main Auditorium', type: 'Hall', building: 'Main Block', roomNumber: 'Ground', capacity: 500, amenities: 'Stage, Audio/Video, AC', isAvailable: true },
      { name: 'Conference Hall', type: 'Hall', building: 'Admin Block', roomNumber: '1st Floor', capacity: 150, amenities: 'Conference Table, Projector', isAvailable: true },
      { name: 'Multipurpose Hall', type: 'Hall', building: 'Block D', roomNumber: 'Ground', capacity: 300, amenities: 'Stage, Audio System', isAvailable: true },
      // Sports
      { name: 'Basketball Court', type: 'Sports', building: 'Sports Complex', roomNumber: 'Outdoor', capacity: 100, amenities: 'Court, Seating', isAvailable: true },
      { name: 'Indoor Sports Hall', type: 'Sports', building: 'Sports Complex', roomNumber: 'Indoor', capacity: 200, amenities: 'Badminton, Table Tennis', isAvailable: true },
      // Libraries
      { name: 'Main Library', type: 'Library', building: 'Library Block', roomNumber: 'All Floors', capacity: 200, amenities: 'Books, Computers, Study Areas', isAvailable: true },
      { name: 'Reference Section', type: 'Library', building: 'Library Block', roomNumber: '2nd Floor', capacity: 50, amenities: 'Reference Books, Silent Zone', isAvailable: true },
      // Meeting Rooms
      { name: 'Meeting Room A', type: 'Meeting', building: 'Admin Block', roomNumber: '201', capacity: 15, amenities: 'Conference Table, Projector', isAvailable: true },
      { name: 'Meeting Room B', type: 'Meeting', building: 'Admin Block', roomNumber: '202', capacity: 10, amenities: 'Whiteboard, Video Conf', isAvailable: true },
      { name: 'Faculty Lounge', type: 'Lounge', building: 'Block A', roomNumber: '301', capacity: 20, amenities: 'Seating, Coffee Machine', isAvailable: true },
      { name: 'Student Common Room', type: 'Common', building: 'Block C', roomNumber: 'Ground', capacity: 50, amenities: 'Seating, TV, Vending Machines', isAvailable: true },
    ]);
    console.log(`Created ${facilities.length} facilities`);

    // Create 100+ Complaints with varied statuses and dates
    const complaints: Partial<Complaint>[] = [];
    const statuses = [ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED];
    const priorities = [Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT];
    const titles = [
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

    for (let i = 0; i < 120; i++) {
      const daysAgo = Math.floor(Math.random() * 90);
      complaints.push({
        title: `${titles[i % titles.length]} - Report #${i + 1}`,
        description: `Detailed description of issue #${i + 1}. This needs attention.`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        submittedById: users[6 + (i % 9)].id,
        departmentId: departments[i % departments.length].id,
        predictedDepartment: departments[i % departments.length].name,
        aiConfidence: 0.75 + Math.random() * 0.24,
        assignedToId: i % 3 === 0 ? users[1 + (i % 3)].id : null,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });
    }
    await dataSource.manager.save(Complaint, complaints);
    console.log(`Created ${complaints.length} complaints`);

    // Create some Bookings
    const bookings: Partial<Booking>[] = [];
    for (let i = 0; i < 30; i++) {
      const startDate = new Date(Date.now() + (i - 15) * 24 * 60 * 60 * 1000);
      startDate.setHours(9 + (i % 8), 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setHours(startDate.getHours() + 2);
      
      bookings.push({
        userId: users[6 + (i % 9)].id,
        facilityId: facilities[i % facilities.length].id,
        startTime: startDate,
        endTime: endDate,
        purpose: `Event/Meeting #${i + 1}`,
        status: i < 20 ? BookingStatus.APPROVED : BookingStatus.PENDING,
      });
    }
    await dataSource.manager.save(Booking, bookings);
    console.log(`Created ${bookings.length} bookings`);

    // Create Maintenance Requests
    const maintenanceRequests: Partial<MaintenanceRequest>[] = [];
    for (let i = 0; i < 25; i++) {
      const daysAgo = Math.floor(Math.random() * 60);
      maintenanceRequests.push({
        title: `Maintenance Issue #${i + 1}`,
        description: `Facility requires maintenance. Issue details #${i + 1}.`,
        status: [MaintenanceStatus.REPORTED, MaintenanceStatus.ASSIGNED, MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.COMPLETED][i % 4],
        priority: priorities[i % priorities.length],
        facilityId: facilities[i % facilities.length].id,
        requesterId: users[6 + (i % 9)].id,
        assignedToId: i % 2 === 0 ? users[3].id : null,
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
      });
    }
    await dataSource.manager.save(MaintenanceRequest, maintenanceRequests);
    console.log(`Created ${maintenanceRequests.length} maintenance requests`);

    // Create Past Papers / Teacher Reviews / Events (requires AddCampusModules migration)
    const facultyUsers = users.filter((u) => u.role === UserRole.FACULTY);
    const studentUsers = users.filter((u) => u.role === UserRole.STUDENT);

    try {
      const pastPapers = await dataSource.manager.save(PastPaper, [
        {
          title: 'CS301 Midterm Spring 2025',
          courseCode: 'CS301',
          courseName: 'Data Structures',
          semester: 'Spring',
          year: 2025,
          departmentId: departments[0].id,
          fileUrl: 'https://storage.uniserve.edu/papers/cs301-mid-2025.pdf',
          uploadedById: facultyUsers[0].id,
          description: 'Midterm exam with answer key',
        },
        {
          title: 'CS301 Final Fall 2024',
          courseCode: 'CS301',
          courseName: 'Data Structures',
          semester: 'Fall',
          year: 2024,
          departmentId: departments[0].id,
          fileUrl: 'https://storage.uniserve.edu/papers/cs301-final-2024.pdf',
          uploadedById: facultyUsers[0].id,
          description: 'Final exam paper',
        },
        {
          title: 'CS401 Quiz 2 Spring 2025',
          courseCode: 'CS401',
          courseName: 'Operating Systems',
          semester: 'Spring',
          year: 2025,
          departmentId: departments[0].id,
          fileUrl: 'https://storage.uniserve.edu/papers/cs401-quiz2-2025.pdf',
          uploadedById: facultyUsers[1]?.id ?? facultyUsers[0].id,
        },
        {
          title: 'EE201 Midterm Fall 2024',
          courseCode: 'EE201',
          courseName: 'Circuit Analysis',
          semester: 'Fall',
          year: 2024,
          fileUrl: 'https://storage.uniserve.edu/papers/ee201-mid-2024.pdf',
          uploadedById: facultyUsers[1]?.id ?? facultyUsers[0].id,
          description: 'Includes numerical problems',
        },
      ]);
      console.log(`Created ${pastPapers.length} past papers`);

      const teacherReviews = await dataSource.manager.save(TeacherReview, [
        {
          teacherName: 'Dr. Fatima Noor',
          department: 'Computer Science',
          courseCode: 'CS301',
          rating: 5,
          comment: 'Excellent teaching style and very approachable.',
          studentId: studentUsers[0].id,
          isAnonymous: true,
        },
        {
          teacherName: 'Dr. Fatima Noor',
          department: 'Computer Science',
          courseCode: 'CS301',
          rating: 4,
          comment: 'Clear lectures, tough but fair exams.',
          studentId: studentUsers[1].id,
          isAnonymous: true,
        },
        {
          teacherName: 'Prof. Ahmed Raza',
          department: 'Computer Science',
          courseCode: 'CS401',
          rating: 5,
          comment: 'Great real-world examples in OS concepts.',
          studentId: studentUsers[2].id,
          isAnonymous: false,
        },
        {
          teacherName: 'Prof. Ahmed Raza',
          department: 'Computer Science',
          courseCode: 'CS401',
          rating: 3,
          comment: 'Good content but pace is a bit fast.',
          studentId: studentUsers[3].id,
          isAnonymous: true,
        },
        {
          teacherName: 'Dr. Fatima Noor',
          department: 'Computer Science',
          rating: 5,
          comment: 'Helpful office hours every week.',
          studentId: studentUsers[4].id,
          isAnonymous: true,
        },
      ]);
      console.log(`Created ${teacherReviews.length} teacher reviews`);

      const events = await dataSource.manager.save(CampusEvent, [
        {
          title: 'Tech Career Fair 2026',
          description: 'Meet recruiters from top tech companies across Pakistan.',
          location: 'Main Auditorium',
          startTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          endTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000),
          capacity: 200,
          createdById: facultyUsers[0].id,
          status: EventStatus.UPCOMING,
        },
        {
          title: 'AI Workshop Series',
          description: 'Hands-on workshop covering ML fundamentals and campus AI tools.',
          location: 'Computer Lab 1',
          startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
          capacity: 40,
          createdById: facultyUsers[1]?.id ?? facultyUsers[0].id,
          status: EventStatus.UPCOMING,
        },
        {
          title: 'Orientation Welcome Day',
          description: 'Welcome session for new students with campus tours.',
          location: 'Multipurpose Hall',
          startTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          endTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000 + 5 * 60 * 60 * 1000),
          capacity: 300,
          createdById: users[0].id,
          status: EventStatus.COMPLETED,
        },
      ]);
      console.log(`Created ${events.length} campus events`);

      const eventRegistrations = await dataSource.manager.save(EventRegistration, [
        {
          eventId: events[0].id,
          userId: studentUsers[0].id,
          status: EventRegistrationStatus.REGISTERED,
        },
        {
          eventId: events[0].id,
          userId: studentUsers[1].id,
          status: EventRegistrationStatus.REGISTERED,
        },
        {
          eventId: events[1].id,
          userId: studentUsers[0].id,
          status: EventRegistrationStatus.REGISTERED,
        },
      ]);
      console.log(`Created ${eventRegistrations.length} event registrations`);
    } catch (err) {
      console.warn(
        'Skipped past papers / teacher reviews / events seed (run AddCampusModules migration first):',
        (err as Error).message,
      );
    }

    console.log('\n✅ Seeding completed successfully!');
    console.log('\nTest Credentials:');
    console.log('Admin: admin@uniserve.edu / password123');
    console.log('Officer: ali.khan@uniserve.edu / password123');
    console.log('Student: muhammad.farooq@uniserve.edu / password123');

    await dataSource.destroy();
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

seed();
