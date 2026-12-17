-- Fictional demo data: 1 manager, 20 employees, 69 past reviews.
insert into public.people (id, name, job, role) values
  ('meera',   'Meera Joshi',      'Operations Manager',        'manager'),
  ('arjun',   'Arjun Nair',       'Cold Store Supervisor',     'employee'),
  ('kavita',  'Kavita Rao',       'Quality Executive',         'employee'),
  ('imran',   'Imran Shaikh',     'Reefer Driver',             'employee'),
  ('sneha',   'Sneha Kulkarni',   'Dispatch Coordinator',      'employee'),
  ('rohit',   'Rohit Patil',      'Reefer Technician',         'employee'),
  ('divya',   'Divya Menon',      'Customer Support Executive','employee'),
  ('suresh',  'Suresh Yadav',     'Forklift Operator',         'employee'),
  ('anita',   'Anita Desai',      'Inventory Executive',       'employee'),
  ('farhan',  'Farhan Qureshi',   'Reefer Driver',             'employee'),
  ('pooja',   'Pooja Bansal',     'Accounts Executive',        'employee'),
  ('vikram',  'Vikram Chauhan',   'Warehouse Associate',       'employee'),
  ('neha',    'Neha Pillai',      'Temperature Monitoring Analyst', 'employee'),
  ('joseph',  'Joseph Dsouza',    'Maintenance Technician',    'employee'),
  ('lakshmi', 'Lakshmi Iyer',     'Purchase Executive',        'employee'),
  ('manoj',   'Manoj Tiwari',     'Warehouse Associate',       'employee'),
  ('ritu',    'Ritu Saxena',      'HR Executive',              'employee'),
  ('karan',   'Karan Malhotra',   'Sales Executive',           'employee'),
  ('geeta',   'Geeta Solanki',    'Packing Associate',         'employee'),
  ('nikhil',  'Nikhil Deshmukh',  'Route Planner',             'employee'),
  ('asif',    'Asif Khan',        'Loading Bay Associate',     'employee');

insert into public.reviews (employee_id, month, quality, attendance, teamwork, comment, created_at)
select e, m::date, q, a, t, c, m::date + interval '27 days 17 hours'
from (values
  ('arjun','2026-06-01',3,4,2,'Stock rotation was right most weeks, with two pallets put in the wrong chamber. On time every day. Shift handover notes left out the chamber 3 door fault. Please write open faults in every handover.'),
  ('arjun','2026-07-01',3,4,3,'Handover notes now list open faults. One batch was rotated out of order and caught before dispatch. Never late. Helped the packing line when asked.'),
  ('arjun','2026-08-01',4,4,3,'No rotation errors this month and the chamber logs were complete. On time every shift. Please start training Vikram on the chamber checks.'),
  ('arjun','2026-09-01',4,5,3,'Logs complete without reminders. Covered four night shifts during the festival rush. Training for Vikram has not started yet, so please fix two sessions next month.'),
  ('arjun','2026-10-01',4,4,4,'Ran both training sessions with Vikram, who now does the morning checks alone. Chamber logs were clean. On time all month.'),
  ('arjun','2026-11-01',5,4,4,'Spotted a slow temperature rise in chamber 2 before the alarm and moved the stock in time. On time every shift. Please write down the steps so other supervisors can follow them.'),

  ('imran','2026-06-01',4,3,3,'All deliveries stayed in temperature range. Late to the yard three times, each time with a call ahead. Helped unload when asked.'),
  ('imran','2026-07-01',4,2,3,'Delivery records were complete. Late five times, and Farhan had to take two of the routes. Please speak to me if the early start is a problem.'),
  ('imran','2026-08-01',4,3,3,'Start time moved to 6:30 and late arrivals dropped to two. No temperature breaches. Trip sheets were complete.'),
  ('imran','2026-09-01',4,4,3,'On time every day this month. No breaches and clean trip sheets. Please share your pre-cooling routine with the newer drivers.'),
  ('imran','2026-10-01',4,4,4,'Showed two new drivers the pre-cooling routine without being chased. On time all month. No rejected loads.'),
  ('imran','2026-11-01',3,4,4,'One load was rejected because the probe reading was not noted at pickup. On time every day. Helped a new driver plan a long route. Please note the probe reading at every pickup.'),

  ('neha','2026-06-01',3,4,3,'Alerts were answered, but four were closed without a reason. On time every shift. Shares the daily sheet when asked.'),
  ('neha','2026-07-01',3,4,3,'Closed alerts now carry a reason most of the time, with two missing. Attendance was steady. Please aim for no blank reasons next month.'),
  ('neha','2026-08-01',4,4,3,'Every alert was closed with a reason. On time all month. Worked mostly alone, so please bring the weekly alert pattern to the Monday meeting.'),
  ('neha','2026-09-01',4,4,4,'Presented the alert pattern every Monday, and the loading bay changed its door routine because of it. No blank reasons. On time.'),
  ('neha','2026-10-01',5,4,4,'Found that one data logger read 1.5 degrees low and had it replaced before any claim came in. On time all month. Helped support answer two customer queries.'),
  ('neha','2026-11-01',4,3,4,'Records were complete. Late twice, both told in advance. Trained the night guard to read the alarm panel. Please set up a backup person for your leave days.'),

  ('kavita','2026-09-01',4,4,3,'Inspection reports were right first time. On time every day. Please send the findings to the store team on the same day.'),
  ('kavita','2026-10-01',4,4,4,'Findings now reach the store team the same day. No report needed a correction. Planned leave was told two weeks ahead.'),
  ('kavita','2026-11-01',5,4,4,'Found a labelling mistake on a vaccine batch that two checks had missed. Reports complete. Walked the packing team through the correct label format.'),

  ('sneha','2026-09-01',3,4,4,'Two vehicles were sent with the wrong paperwork and fixed at the gate. On time every day. Offered to help accounts with delivery proofs.'),
  ('sneha','2026-10-01',3,4,4,'One paperwork slip this month, caught before the vehicle left. Never late. Calls drivers early when a slot changes. Please use the gate checklist for every vehicle.'),
  ('sneha','2026-11-01',4,4,4,'Used the gate checklist for every vehicle and had no paperwork errors. On time. Kept drivers and customers informed during the highway closure.'),

  ('rohit','2026-09-01',4,3,2,'Repairs held with no repeat breakdowns. Late twice with notice. The handover did not mention a part on order, and the next shift opened the same unit again.'),
  ('rohit','2026-10-01',4,3,2,'Good repair work, with all units back within a day. Two late starts. Handover notes are still missing parts on order. Please fill the parts column every shift.'),
  ('rohit','2026-11-01',4,4,3,'Parts column was filled on every handover. No repeat breakdowns. On time all month. Helped Joseph with the compressor when asked.'),

  ('divya','2026-09-01',4,4,4,'Customer replies were accurate and sent the same day. On time. Took over complaint calls during the Pune delay without being asked.'),
  ('divya','2026-10-01',4,5,4,'Covered two Sundays when the team was short. Replies were accurate. Shared common questions with sales.'),
  ('divya','2026-11-01',3,4,4,'Three replies gave the wrong delivery slot and were corrected the same day. On time every day. Please check the route plan before you confirm a slot.'),

  ('suresh','2026-09-01',3,2,3,'Loading was safe, with one damaged pallet. Absent four days without notice, and Manoj had to cover. Please call before 7 if you cannot come.'),
  ('suresh','2026-10-01',3,2,3,'Absent three days, one without a call. No damaged pallets. Helps on the bay when asked.'),
  ('suresh','2026-11-01',3,3,3,'One absence, told the evening before. Two pallets were stacked too high and were restacked in the shift. Helped unload the late container when asked.'),

  ('anita','2026-09-01',4,4,3,'Stock count matched the system within the limit. On time every day. Handover was complete.'),
  ('anita','2026-10-01',4,4,3,'Count was right first time again. On time. Please teach Vikram the cycle count so that there is a backup.'),
  ('anita','2026-11-01',5,4,4,'Traced a three month old stock difference to a unit conversion mistake and closed it. Taught Vikram the cycle count. On time all month.'),

  ('farhan','2026-09-01',3,5,4,'Took two extra routes when the team was short. One trip sheet was incomplete. Offered to guide a new driver.'),
  ('farhan','2026-10-01',3,4,4,'Two trip sheets came back without the closing temperature. On time every day. Please complete the sheet before you hand over the keys.'),
  ('farhan','2026-11-01',4,4,4,'All trip sheets were complete and no load was rejected. On time. Shared the new toll route with other drivers without being asked.'),

  ('pooja','2026-09-01',4,4,3,'Invoices went out on time with no corrections. On time every day. Answers the dispatch team when asked.'),
  ('pooja','2026-10-01',3,4,3,'Four invoices had the wrong tax code and were corrected before month end. Attendance was good. Please check the tax code list before posting.'),
  ('pooja','2026-11-01',4,4,3,'No tax code errors this month and every invoice was posted within two days. On time. Handover before leave was complete.'),

  ('vikram','2026-09-01',2,3,3,'Picked the wrong batch five times, and most orders needed a second check. Two late starts with notice. Helps when asked. Please read the batch number aloud before picking.'),
  ('vikram','2026-10-01',3,4,3,'Wrong picks fell to one. Learned the chamber checks and now does the morning round alone. On time every day.'),
  ('vikram','2026-11-01',3,4,4,'One wrong pick, caught in the shift. Learned the cycle count and offered to cover for inventory. On time all month.'),

  ('joseph','2026-09-01',4,4,3,'Planned maintenance was finished on schedule. On time. Please label the spare parts shelf so that others can find items.'),
  ('joseph','2026-10-01',4,4,3,'All planned maintenance was done, with no repeat faults. The spare parts shelf is still not labelled. On time every day.'),
  ('joseph','2026-11-01',4,5,4,'Came in on two holidays for the compressor failure. Shelf is labelled and the night shift found parts without calling. Work was right first time.'),

  ('lakshmi','2026-09-01',3,4,3,'Orders were placed on time, with one wrong quantity corrected by the vendor. On time every day. Replies to store queries when asked.'),
  ('lakshmi','2026-10-01',4,4,3,'No order errors. Found a second supplier for gel packs at a lower price. On time. Please tell the store team about delivery dates before they ask.'),
  ('lakshmi','2026-11-01',4,4,4,'Sends delivery dates to the store every Monday. Orders were right first time. On time all month.'),

  ('manoj','2026-09-01',3,5,4,'Covered four shifts for an absent colleague. Two labels were placed wrong and fixed in the shift. Offers help on the bay.'),
  ('manoj','2026-10-01',3,4,4,'Good month. One mixed pallet, separated before loading. On time. Helped the new packer settle in without being asked.'),
  ('manoj','2026-11-01',2,4,3,'Six mixed pallets this month and most loads needed a recheck. On time every day. Helped when asked. Please sort by customer before you wrap.'),

  ('ritu','2026-09-01',4,4,4,'Payroll inputs were complete and on time. Never late. Set up the safety training list without being asked.'),
  ('ritu','2026-10-01',4,4,4,'Closed two open positions in the month. Records were complete. Planned leave was told early.'),
  ('ritu','2026-11-01',4,3,4,'Records were complete. Three late starts, told in advance. Ran the induction for two new drivers. Please finish the leave policy draft.'),

  ('karan','2026-09-01',3,3,2,'Two quotes used old rates and were reissued. Late twice with notice. Promised a delivery date to a customer without asking dispatch.'),
  ('karan','2026-10-01',3,3,2,'Quotes were mostly right. Again confirmed a pickup without telling dispatch, and the vehicle was not free. Please confirm slots with Sneha first.'),
  ('karan','2026-11-01',4,3,3,'Every quote used the right rates. Checked slots with dispatch before confirming. Three late starts, each with a message.'),

  ('geeta','2026-09-01',4,4,3,'Packing was right first time with no gel pack shortages. On time every day. Helps the line when asked.'),
  ('geeta','2026-10-01',4,4,4,'No packing errors. Showed a new packer how to place the data logger. On time all month.'),
  ('geeta','2026-11-01',4,2,4,'Packing was right first time. Absent five days, two without notice, so the line ran short. Helped train the new packer before that. Please tell me early if leave is needed.'),

  ('nikhil','2026-09-01',4,4,3,'Routes were planned a day ahead and fuel use fell. On time. Drivers ask for earlier notice of changes.'),
  ('nikhil','2026-10-01',3,4,3,'Two routes missed a customer time window and were replanned the same day. On time every day. Please call the driver when a route changes after 6 pm.'),
  ('nikhil','2026-11-01',4,4,4,'Called drivers on every late change. No missed time windows. On time. Offered to plan the Goa route for the sales team.'),

  ('asif','2026-09-01',3,3,3,'Loading was correct, with one door left open too long and closed by the next person. Two late starts with notice. Helps when asked.'),
  ('asif','2026-10-01',3,3,3,'Bay door was closed on time every load. One load was placed in the wrong order and fixed before departure. Late twice with notice.'),
  ('asif','2026-11-01',3,4,3,'On time every day this month. One wrong load sequence, fixed in the shift. Handover was complete. Please check the route sheet before loading.')
) as v(e, m, q, a, t, c);
