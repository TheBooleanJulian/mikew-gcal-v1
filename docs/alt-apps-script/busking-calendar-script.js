/**
 * NAC Busking Performance Calendar Scraper
 * This script runs daily to check for new busking performances and add them to Google Calendar
 */

// Configuration - declare once at the top
const CALENDAR_ID = 'YOUR_CALENDAR_ID@group.calendar.google.com';
const BUSKER_PROFILE_URL = 'https://eservices.nac.gov.sg/Busking/busker/profile/dbc5b6bc-e22a-4e60-9fe4-f4d6a1aa17a4';
const BUSKER_NAME = 'FattKew The OneBoyBand';

/**
 * Main function to run daily - set this as a trigger
 */
function dailyBuskingSync() {
  try {
    console.log('Starting daily busking sync...');
    
    // Get the calendar
    const calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    if (!calendar) {
      throw new Error('Could not access the specified calendar');
    }
    
    // Scrape performance data
    const performances = scrapePerformances();
    
    // Add new events to calendar
    let addedCount = 0;
    performances.forEach(performance => {
      if (addEventToCalendar(calendar, performance)) {
        addedCount++;
      }
    });
    
    console.log(`Successfully added ${addedCount} new performances to calendar`);
    
  } catch (error) {
    console.error('Error in dailyBuskingSync:', error);
    sendErrorNotification(error);
  }
}

/**
 * Scrape performance data from the NAC website
 * Multiple approaches to handle JavaScript-rendered content
 */
function scrapePerformances() {
  try {
    // Approach 1: Try to find API endpoints that load the schedule data
    const apiPerformances = tryApiEndpoints();
    if (apiPerformances.length > 0) {
      return apiPerformances;
    }
    
    // Approach 2: Enhanced HTML scraping with multiple attempts
    const htmlPerformances = scrapeFromHtml();
    if (htmlPerformances.length > 0) {
      return htmlPerformances;
    }
    
    // Approach 3: Try alternative URL patterns
    const alternativePerformances = tryAlternativeUrls();
    return alternativePerformances;
    
  } catch (error) {
    console.error('Error scraping performances:', error);
    return [];
  }
}

/**
 * Try to find and call API endpoints that might contain schedule data
 */
function tryApiEndpoints() {
  const performances = [];
  const buskerId = 'dbc5b6bc-e22a-4e60-9fe4-f4d6a1aa17a4';
  
  // Common API endpoint patterns for booking systems
  const possibleEndpoints = [
    `https://eservices.nac.gov.sg/Busking/api/busker/${buskerId}/schedule`,
    `https://eservices.nac.gov.sg/Busking/api/busker/${buskerId}/performances`,
    `https://eservices.nac.gov.sg/Busking/api/busker/${buskerId}/bookings`,
    `https://eservices.nac.gov.sg/api/busking/schedule/${buskerId}`,
    `https://eservices.nac.gov.sg/api/busker/${buskerId}`,
    `https://eservices.nac.gov.sg/Busking/busker/schedule/${buskerId}`
  ];
  
  for (const endpoint of possibleEndpoints) {
    try {
      console.log(`Trying API endpoint: ${endpoint}`);
      
      const response = UrlFetchApp.fetch(endpoint, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': BUSKER_PROFILE_URL,
          'X-Requested-With': 'XMLHttpRequest'
        },
        muteHttpExceptions: true
      });
      
      if (response.getResponseCode() === 200) {
        const content = response.getContentText();
        console.log(`Success from ${endpoint}: ${content.substring(0, 200)}...`);
        
        try {
          const data = JSON.parse(content);
          const parsed = parseApiResponse(data);
          if (parsed.length > 0) {
            return parsed;
          }
        } catch (jsonError) {
          const htmlParsed = parsePerformanceData(content);
          if (htmlParsed.length > 0) {
            return htmlParsed;
          }
        }
      }
      
    } catch (error) {
      console.log(`Failed endpoint ${endpoint}: ${error.message}`);
      continue;
    }
  }
  
  return performances;
}

/**
 * Enhanced HTML scraping with delay and multiple attempts
 */
function scrapeFromHtml() {
  try {
    const attempts = [
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
        }
      },
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      }
    ];
    
    for (const attempt of attempts) {
      try {
        const response = UrlFetchApp.fetch(BUSKER_PROFILE_URL, {
          method: 'GET',
          headers: attempt.headers,
          followRedirects: true,
          muteHttpExceptions: true
        });
        
        if (response.getResponseCode() === 200) {
          const content = response.getContentText();
          
          // Look for script tags that might contain data
          const scriptMatches = content.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
          if (scriptMatches) {
            for (const script of scriptMatches) {
              const jsonMatches = script.match(/\{[\s\S]*?\}/g);
              if (jsonMatches) {
                for (const jsonStr of jsonMatches) {
                  try {
                    const data = JSON.parse(jsonStr);
                    const performances = parseApiResponse(data);
                    if (performances.length > 0) {
                      return performances;
                    }
                  } catch (e) {
                    // Continue trying other matches
                  }
                }
              }
            }
          }
          
          return parsePerformanceData(content);
        }
        
      } catch (error) {
        console.log(`HTML scraping attempt failed: ${error.message}`);
        continue;
      }
    }
    
    return [];
    
  } catch (error) {
    console.error('Error in enhanced HTML scraping:', error);
    return [];
  }
}

/**
 * Try alternative URL patterns that might contain schedule data
 */
function tryAlternativeUrls() {
  const buskerId = 'dbc5b6bc-e22a-4e60-9fe4-f4d6a1aa17a4';
  const alternativeUrls = [
    `${BUSKER_PROFILE_URL}/schedule`,
    `${BUSKER_PROFILE_URL}/performances`,
    `${BUSKER_PROFILE_URL}/calendar`,
    `https://eservices.nac.gov.sg/Busking/schedule?busker=${buskerId}`,
    `https://eservices.nac.gov.sg/Busking/calendar?busker=${buskerId}`,
  ];
  
  for (const url of alternativeUrls) {
    try {
      console.log(`Trying alternative URL: ${url}`);
      const response = UrlFetchApp.fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Google Apps Script)',
        },
        muteHttpExceptions: true
      });
      
      if (response.getResponseCode() === 200) {
        const content = response.getContentText();
        const performances = parsePerformanceData(content);
        if (performances.length > 0) {
          console.log(`Found data at: ${url}`);
          return performances;
        }
      }
    } catch (error) {
      console.log(`Failed URL ${url}: ${error.message}`);
      continue;
    }
  }
  
  return [];
}

/**
 * Parse API response data (JSON format)
 */
function parseApiResponse(data) {
  const performances = [];
  
  try {
    let scheduleData = data;
    
    if (data.schedule) scheduleData = data.schedule;
    if (data.performances) scheduleData = data.performances;
    if (data.bookings) scheduleData = data.bookings;
    if (data.events) scheduleData = data.events;
    if (data.data) scheduleData = data.data;
    
    const items = Array.isArray(scheduleData) ? scheduleData : [scheduleData];
    
    for (const item of items) {
      if (item && (item.date || item.startTime || item.datetime)) {
        const performance = {
          title: `${BUSKER_NAME} - ${item.location || item.venue || 'Busking Performance'}`,
          location: item.location || item.venue || item.address || 'NAC Designated Location',
          startTime: parseDateTime(item.date || item.startTime || item.datetime),
          endTime: parseDateTime(item.endDate || item.endTime || item.endDatetime) || 
                   new Date((parseDateTime(item.date || item.startTime || item.datetime)).getTime() + 2 * 60 * 60 * 1000),
          description: `Busking Performance by ${BUSKER_NAME}\n` +
                      `Acts: ${item.acts || 'Harpy Flute, Oneboyband, Vocaloid & Jam Gym'}\n` +
                      `Source: NAC Busking Portal`
        };
        
        if (performance.startTime && performance.startTime > new Date()) {
          performances.push(performance);
        }
      }
    }
    
  } catch (error) {
    console.error('Error parsing API response:', error);
  }
  
  return performances;
}

/**
 * Parse performance data from HTML content
 */
function parsePerformanceData(htmlContent) {
  const performances = [];
  
  try {
    // Look for table rows with date/time information
    const tableMatches = htmlContent.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
    if (tableMatches) {
      for (const row of tableMatches) {
        const dateMatch = row.match(/(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/);
        const timeMatch = row.match(/(\d{1,2}:\d{2}(?:\s*[AP]M)?)/i);
        const locationMatch = row.match(/(?:location|venue)[^>]*>([^<]+)</i);
        
        if (dateMatch && timeMatch) {
          const performance = createPerformance(
            dateMatch[1],
            timeMatch[1],
            locationMatch ? locationMatch[1] : 'NAC Designated Location'
          );
          if (performance) performances.push(performance);
        }
      }
    }
    
    // Look for div elements with data attributes
    const divMatches = htmlContent.match(/<div[^>]*data-[^>]*>([\s\S]*?)<\/div>/gi);
    if (divMatches) {
      for (const div of divMatches) {
        const dateAttr = div.match(/data-date=["']([^"']+)["']/);
        const timeAttr = div.match(/data-time=["']([^"']+)["']/);
        const venueAttr = div.match(/data-venue=["']([^"']+)["']/);
        
        if (dateAttr && timeAttr) {
          const performance = createPerformance(
            dateAttr[1],
            timeAttr[1],
            venueAttr ? venueAttr[1] : 'NAC Designated Location'
          );
          if (performance) performances.push(performance);
        }
      }
    }
    
    // Look for JavaScript variables containing schedule data
    const jsVarMatches = htmlContent.match(/(?:schedule|events|bookings|performances)\s*[:=]\s*(\[[\s\S]*?\])/gi);
    if (jsVarMatches) {
      for (const jsVar of jsVarMatches) {
        try {
          const jsonMatch = jsVar.match(/(\[[\s\S]*?\])/);
          if (jsonMatch) {
            const data = JSON.parse(jsonMatch[1]);
            const parsed = parseApiResponse(data);
            performances.push(...parsed);
          }
        } catch (e) {
          // Continue if JSON parsing fails
        }
      }
    }
    
    // Remove duplicates based on start time
    const uniquePerformances = performances.filter((performance, index, self) =>
      index === self.findIndex(p => p.startTime && p.startTime.getTime() === performance.startTime.getTime())
    );
    
    console.log(`Parsed ${uniquePerformances.length} performances from HTML`);
    return uniquePerformances;
    
  } catch (error) {
    console.error('Error parsing HTML performance data:', error);
    return [];
  }
}

/**
 * Helper function to create performance object
 */
function createPerformance(dateStr, timeStr, location) {
  try {
    const startTime = parseDateTimeString(dateStr, timeStr);
    if (!startTime || startTime <= new Date()) {
      return null;
    }
    
    const endTime = new Date(startTime.getTime() + 2 * 60 * 60 * 1000);
    
    return {
      title: `${BUSKER_NAME} - Busking Performance`,
      location: location.trim(),
      startTime: startTime,
      endTime: endTime,
      description: `Busking Performance by ${BUSKER_NAME}\n` +
                  `Acts: Harpy Flute, Oneboyband, Vocaloid & Jam Gym\n` +
                  `Location: ${location}\n` +
                  `Source: NAC Busking Portal`
    };
    
  } catch (error) {
    console.error(`Error creating performance: ${dateStr} ${timeStr}`, error);
    return null;
  }
}

/**
 * Parse date and time strings into a Date object
 */
function parseDateTimeString(dateStr, timeStr) {
  try {
    let date, time;
    
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      date = new Date(parts[2], parts[1] - 1, parts[0]);
    } else if (dateStr.includes('-')) {
      date = new Date(dateStr);
    } else {
      return null;
    }
    
    const timeMatch = timeStr.match(/(\d{1,2}):(\d{2})(?:\s*([AP]M))?/i);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      const ampm = timeMatch[3];
      
      if (ampm) {
        if (ampm.toUpperCase() === 'PM' && hours !== 12) hours += 12;
        if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
      }
      
      date.setHours(hours, minutes, 0, 0);
    }
    
    return date;
    
  } catch (error) {
    console.error(`Error parsing date/time: ${dateStr} ${timeStr}`, error);
    return null;
  }
}

/**
 * Parse date/time strings into Date objects
 */
function parseDateTime(dateStr) {
  if (!dateStr) return null;
  
  try {
    if (typeof dateStr === 'string') {
      if (dateStr.includes('T') || dateStr.includes('Z')) {
        return new Date(dateStr);
      }
      
      const formats = [
        /(\d{1,2})\/(\d{1,2})\/(\d{4})/,
        /(\d{4})-(\d{1,2})-(\d{1,2})/,
        /(\d{1,2})-(\d{1,2})-(\d{4})/,
      ];
      
      for (const format of formats) {
        const match = dateStr.match(format);
        if (match) {
          return new Date(dateStr);
        }
      }
    }
    
    return new Date(dateStr);
    
  } catch (error) {
    console.error(`Error parsing date: ${dateStr}`, error);
    return null;
  }
}

/**
 * Add a performance event to the Google Calendar
 */
function addEventToCalendar(calendar, performance) {
  try {
    const existingEvents = calendar.getEvents(performance.startTime, performance.endTime, {
      search: performance.title
    });
    
    if (existingEvents.length > 0) {
      console.log(`Event already exists: ${performance.title}`);
      return false;
    }
    
    const event = calendar.createEvent(
      performance.title,
      performance.startTime,
      performance.endTime,
      {
        location: performance.location,
        description: performance.description,
        guests: '',
        sendInvites: false
      }
    );
    
    console.log(`Added event: ${performance.title} at ${performance.location}`);
    return true;
    
  } catch (error) {
    console.error(`Error adding event to calendar:`, error);
    return false;
  }
}

/**
 * Send error notification email
 */
function sendErrorNotification(error) {
  try {
    const subject = 'NAC Busking Calendar Sync Error';
    const body = `
      An error occurred while syncing busking performances to your calendar:
      
      Error: ${error.message}
      Time: ${new Date()}
      
      Please check the Google Apps Script logs for more details.
    `;
    
    // Uncomment and replace with your email address
    // GmailApp.sendEmail('your-email@gmail.com', subject, body);
    
  } catch (emailError) {
    console.error('Failed to send error notification:', emailError);
  }
}

/**
 * Set up daily trigger for the sync function
 */
function setupDailyTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'dailyBuskingSync') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  
  ScriptApp.newTrigger('dailyBuskingSync')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .create();
  
  console.log('Daily trigger set up successfully');
}

/**
 * Test function to verify calendar access
 */
function testCalendarAccess() {
  try {
    const calendar = CalendarApp.getCalendarById(CALENDAR_ID);
    
    if (calendar) {
      console.log(`Successfully accessed calendar: ${calendar.getName()}`);
      
      const testEvent = calendar.createEvent(
        'Test Event - NAC Busking Sync',
        new Date(),
        new Date(Date.now() + 60 * 60 * 1000),
        {
          description: 'This is a test event created by the busking sync script'
        }
      );
      
      console.log('Test event created successfully');
      
      Utilities.sleep(5000);
      testEvent.deleteEvent();
      console.log('Test event deleted');
      
    } else {
      throw new Error('Could not access the specified calendar');
    }
    
  } catch (error) {
    console.error('Calendar access test failed:', error);
  }
}

/**
 * Advanced debugging function - logs all found elements and patterns
 */
function debugScraping() {
  console.log('=== DEBUGGING SCRAPING ===');
  
  try {
    const response = UrlFetchApp.fetch(BUSKER_PROFILE_URL, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const content = response.getContentText();
    console.log(`Page content length: ${content.length} characters`);
    
    // Log all script tags
    const scripts = content.match(/<script[^>]*>[\s\S]*?<\/script>/gi) || [];
    console.log(`Found ${scripts.length} script tags`);
    
    scripts.forEach((script, index) => {
      if (script.includes('schedule') || script.includes('booking') || script.includes('performance') || script.includes('calendar')) {
        console.log(`--- Script ${index + 1} (relevant) ---`);
        console.log(script.substring(0, 500) + '...');
      }
    });
    
    // Log all data attributes
    const dataAttrs = content.match(/data-[a-zA-Z-]+\s*=\s*["'][^"']*["']/g) || [];
    console.log(`Found ${dataAttrs.length} data attributes:`);
    dataAttrs.forEach(attr => console.log(`  ${attr}`));
    
    // Log relevant class names
    const classNames = content.match(/class\s*=\s*["']([^"']*)["']/g) || [];
    const relevantClasses = classNames.filter(cls => 
      /schedule|calendar|booking|performance|event|date|time/i.test(cls)
    );
    console.log(`Found ${relevantClasses.length} relevant class names:`);
    relevantClasses.forEach(cls => console.log(`  ${cls}`));
    
    // Log relevant IDs
    const ids = content.match(/id\s*=\s*["']([^"']*)["']/g) || [];
    const relevantIds = ids.filter(id => 
      /schedule|calendar|booking|performance|event|date|time/i.test(id)
    );
    console.log(`Found ${relevantIds.length} relevant IDs:`);
    relevantIds.forEach(id => console.log(`  ${id}`));
    
    // Look for dates
    const dates = content.match(/\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}-\d{4}/g) || [];
    console.log(`Found ${dates.length} date patterns:`);
    dates.forEach(date => console.log(`  ${date}`));
    
    // Look for times
    const times = content.match(/\d{1,2}:\d{2}(?:\s*[AP]M)?/gi) || [];
    console.log(`Found ${times.length} time patterns:`);
    times.forEach(time => console.log(`  ${time}`));
    
    // Look for potential API endpoints
    const apiUrls = content.match(/['"](?:\/api\/[^'"]+|\/Busking\/api\/[^'"]+)['"]/g) || [];
    console.log(`Found ${apiUrls.length} potential API endpoints:`);
    apiUrls.forEach(url => console.log(`  ${url}`));
    
    // Look for JSON patterns
    const jsonPatterns = content.match(/\{[^{}]*(?:"date"|"time"|"schedule"|"booking"|"performance")[^{}]*\}/g) || [];
    console.log(`Found ${jsonPatterns.length} JSON-like patterns with date/time:`);
    jsonPatterns.forEach(json => console.log(`  ${json.substring(0, 200)}...`));
    
  } catch (error) {
    console.error('Debug scraping failed:', error);
  }
}

/**
 * Test specific patterns you find from debugging
 */
function testSpecificPattern(pattern) {
  try {
    const response = UrlFetchApp.fetch(BUSKER_PROFILE_URL, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const content = response.getContentText();
    const matches = content.match(new RegExp(pattern, 'gi')) || [];
    
    console.log(`Testing pattern: ${pattern}`);
    console.log(`Found ${matches.length} matches:`);
    matches.forEach((match, index) => {
      console.log(`  Match ${index + 1}: ${match}`);
    });
    
    return matches;
    
  } catch (error) {
    console.error('Pattern test failed:', error);
    return [];
  }
}

/**
 * Monitor for page changes
 */
function monitorPageChanges() {
  const currentHash = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, 
    UrlFetchApp.fetch(BUSKER_PROFILE_URL).getContentText()
  ).map(byte => (byte + 256).toString(16).slice(-2)).join('');
  
  const properties = PropertiesService.getScriptProperties();
  const lastHash = properties.getProperty('PAGE_HASH');
  
  if (lastHash && lastHash !== currentHash) {
    console.log('Page has changed! New content may be available.');
    
    // Uncomment to send email notification
    // GmailApp.sendEmail(
    //   'your-email@gmail.com',
    //   'NAC Busking Page Changed',
    //   'The busker profile page has been updated. New schedule data might be available.'
    // );
  }
  
  properties.setProperty('PAGE_HASH', currentHash);
  return lastHash !== currentHash;
}