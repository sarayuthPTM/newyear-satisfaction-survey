/**
 * โมดูลคำนวณสถิติสำหรับรายงานผลแบบประเมินความพึงพอใจ
 * คำนวณค่าเฉลี่ย (x̄), ส่วนเบี่ยงเบนมาตรฐานตัวอย่าง (S.D.), ร้อยละ และเกณฑ์แปลผลมาตรฐาน 5 ระดับ
 */
window.SurveyStats = (function () {
  function interpretMean(mean) {
    if (mean === null || mean === undefined || isNaN(mean) || mean <= 0) {
      return { level: 'ไม่มีข้อมูล', badgeClass: 'bg-slate-100 text-slate-600' };
    }
    if (mean >= 4.51) {
      return { level: 'มากที่สุด', badgeClass: 'bg-blue-100 text-blue-900' };
    }
    if (mean >= 3.51) {
      return { level: 'มาก', badgeClass: 'bg-emerald-100 text-emerald-800' };
    }
    if (mean >= 2.51) {
      return { level: 'ปานกลาง', badgeClass: 'bg-amber-100 text-amber-800' };
    }
    if (mean >= 1.51) {
      return { level: 'น้อย', badgeClass: 'bg-orange-100 text-orange-800' };
    }
    return { level: 'น้อยที่สุด', badgeClass: 'bg-red-100 text-red-800' };
  }

  function calcMean(values) {
    if (!values.length) return 0;
    var sum = 0;
    for (var i = 0; i < values.length; i++) sum += values[i];
    return sum / values.length;
  }

  function calcStdDevSample(values, mean) {
    if (values.length < 2) return 0;
    var m = mean !== undefined ? mean : calcMean(values);
    var sqSum = 0;
    for (var i = 0; i < values.length; i++) {
      var diff = values[i] - m;
      sqSum += diff * diff;
    }
    return Math.sqrt(sqSum / (values.length - 1));
  }

  function countByField(responses, field, orderedLabels) {
    var counts = {};
    if (Array.isArray(orderedLabels)) {
      orderedLabels.forEach(function (label) {
        counts[label] = 0;
      });
    }
    responses.forEach(function (row) {
      var val = (row[field] || 'ไม่ระบุ').toString().trim() || 'ไม่ระบุ';
      counts[val] = (counts[val] || 0) + 1;
    });
    var total = responses.length;
    var entries = Object.keys(counts).map(function (label) {
      return {
        label: label,
        count: counts[label],
        percent: total > 0 ? (counts[label] / total) * 100 : 0
      };
    });
    return entries;
  }

  function analyze(responses) {
    var categories = window.APP_CONFIG.CATEGORIES;
    var allQuestions = window.getAllQuestions();
    var totalRespondents = responses.length;

    var itemStats = {};
    var categoryStats = [];
    var scoreDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    var allIndividualMeans = [];
    var allRatingValues = [];

    // Per-question statistics
    allQuestions.forEach(function (q) {
      var values = [];
      var dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      responses.forEach(function (r) {
        var num = Number(r.scores ? r.scores[q.id] : r[q.id]);
        if (num >= 1 && num <= 5) {
          values.push(num);
          dist[num] = (dist[num] || 0) + 1;
          scoreDistribution[num] = (scoreDistribution[num] || 0) + 1;
          allRatingValues.push(num);
        }
      });
      var mean = calcMean(values);
      var sd = calcStdDevSample(values, mean);
      var percent = (mean / 5) * 100;
      var interp = interpretMean(mean);

      itemStats[q.id] = {
        id: q.id,
        text: q.text,
        categoryId: q.categoryId,
        n: values.length,
        mean: mean,
        sd: sd,
        percent: percent,
        level: interp.level,
        badgeClass: interp.badgeClass,
        dist: dist
      };
    });

    // Per-category statistics (based on respondents' category averages)
    categories.forEach(function (cat) {
      var catPersonMeans = [];
      responses.forEach(function (r) {
        var vals = [];
        cat.items.forEach(function (item) {
          var num = Number(r.scores ? r.scores[item.id] : r[item.id]);
          if (num >= 1 && num <= 5) vals.push(num);
        });
        if (vals.length > 0) catPersonMeans.push(calcMean(vals));
      });
      var catItemMeans = cat.items.map(function (item) { return itemStats[item.id].mean; });
      var mean = catPersonMeans.length ? calcMean(catPersonMeans) : 0;
      var sd = calcStdDevSample(catPersonMeans, mean);
      var percent = (mean / 5) * 100;
      var interp = interpretMean(mean);

      categoryStats.push({
        id: cat.id,
        title: cat.title,
        shortTitle: cat.shortTitle,
        n: catPersonMeans.length,
        mean: mean,
        sd: sd,
        percent: percent,
        level: interp.level,
        badgeClass: interp.badgeClass,
        itemMeans: catItemMeans,
        items: cat.items.map(function (item) { return itemStats[item.id]; })
      });
    });

    // Overall statistics across respondents
    responses.forEach(function (r) {
      var vals = [];
      allQuestions.forEach(function (q) {
        var num = Number(r.scores ? r.scores[q.id] : r[q.id]);
        if (num >= 1 && num <= 5) vals.push(num);
      });
      if (vals.length > 0) allIndividualMeans.push(calcMean(vals));
    });

    var overallMean = allIndividualMeans.length ? calcMean(allIndividualMeans) : 0;
    var overallSD = calcStdDevSample(allIndividualMeans, overallMean);
    var overallPercent = (overallMean / 5) * 100;
    var overallInterp = interpretMean(overallMean);

    var highSatisfactionCount = scoreDistribution[5] + scoreDistribution[4];
    var totalScoreAnswers = allRatingValues.length;
    var highSatisfactionPercent = totalScoreAnswers > 0 ? (highSatisfactionCount / totalScoreAnswers) * 100 : 0;

    // Best and lowest items
    var rankedItems = allQuestions
      .map(function (q) { return itemStats[q.id]; })
      .filter(function (s) { return s.n > 0; })
      .sort(function (a, b) { return b.mean - a.mean; });

    // Comments
    var highlights = [];
    var improvements = [];
    responses.forEach(function (r) {
      var h = (r.commentHighlight || '').trim();
      var imp = (r.commentImprove || '').trim();
      if (h) {
        highlights.push({
          text: h,
          role: r.role || '-',
          department: r.department || '-',
          timestamp: r.timestamp || ''
        });
      }
      if (imp) {
        improvements.push({
          text: imp,
          role: r.role || '-',
          department: r.department || '-',
          timestamp: r.timestamp || ''
        });
      }
    });

    return {
      totalRespondents: totalRespondents,
      totalScoreAnswers: totalScoreAnswers,
      overallMean: overallMean,
      overallSD: overallSD,
      overallPercent: overallPercent,
      overallLevel: overallInterp.level,
      overallBadgeClass: overallInterp.badgeClass,
      highSatisfactionPercent: highSatisfactionPercent,
      scoreDistribution: scoreDistribution,
      itemStats: itemStats,
      categoryStats: categoryStats,
      topItem: rankedItems.length ? rankedItems[0] : null,
      bottomItem: rankedItems.length ? rankedItems[rankedItems.length - 1] : null,
      demographics: {
        gender: countByField(responses, 'gender', window.APP_CONFIG.DEMOGRAPHICS.gender),
        role: countByField(responses, 'role', window.APP_CONFIG.DEMOGRAPHICS.role),
        department: countByField(responses, 'department', window.APP_CONFIG.DEMOGRAPHICS.department),
        ageGroup: countByField(responses, 'ageGroup', window.APP_CONFIG.DEMOGRAPHICS.ageGroup)
      },
      comments: {
        highlights: highlights,
        improvements: improvements
      }
    };
  }

  // สร้างข้อมูลตัวอย่างสำหรับโหมด Demo (ก่อนเชื่อมต่อ Google Sheet จริง)
  function generateDemoResponses() {
    var samples = [
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี', ageGroup: '35–44 ปี', s: [5,5,5,4,5,5,5,4,5,4,5,5,5,5,5], h: 'บรรยากาศอบอุ่นมากครับ พิธีกรสนุกสนาน ของรางวัลเยอะและลุ้นสนุกสุดๆ', imp: 'อยากให้เพิ่มจุดถ่ายรูปธีมปีใหม่อีก 1–2 มุมครับ' },
      { gender: 'ชาย', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ คณิตศาสตร์', ageGroup: '25–34 ปี', s: [4,5,5,4,5,5,4,4,4,4,5,5,5,5,5], h: 'กิจกรรมจับสลากสนุกและโปร่งใสมาก ทีมงานดูแลดีตลอดงาน', imp: 'เครื่องดื่มบางรายการหมดไวในช่วงท้ายงาน อยากให้เติมเพิ่ม' },
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ ภาษาไทย', ageGroup: '45–54 ปี', s: [5,4,5,5,4,5,5,4,5,5,4,5,5,5,5], h: 'อาหารอร่อยและสะอาดมาก การแสดงของน้องๆ น่ารักสร้างรอยยิ้ม', imp: 'ควรเพิ่มพัดลมหรือปรับแอร์บริเวณด้านหลังห้องประชุม' },
      { gender: 'หญิง', role: 'พนักงานราชการ', department: 'กลุ่มสาระฯ ภาษาต่างประเทศ', ageGroup: '25–34 ปี', s: [5,5,5,5,5,5,5,5,4,5,5,4,5,5,5], h: 'เพลงและแสงสีสวยมาก ถ่ายรูปออกมาสวยทุกมุมเลยค่ะ', imp: 'เวลาการแสดงบนเวทีบางช่วงอาจจะยืดไปนิดหน่อย จัดให้กระชับขึ้นจะดีมาก' },
      { gender: 'ชาย', role: 'บุคลากรทางการศึกษา / เจ้าหน้าที่', department: 'งานสนับสนุน / สำนักงาน / งานบุคคล / อื่นๆ', ageGroup: '35–44 ปี', s: [4,4,4,4,4,5,4,4,4,4,5,5,5,5,4], h: 'เป็นกิจกรรมที่ทำให้ทุกคนทุกฝ่ายได้มาพูดคุยกันอย่างเป็นกันเอง', imp: 'อยากให้แจ้งกติกาการแลกของขวัญล่วงหน้าก่อนวันงานอย่างน้อย 1 สัปดาห์' },
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ สังคมศึกษา ศาสนา และวัฒนธรรม', ageGroup: '45–54 ปี', s: [5,4,5,4,5,4,5,4,5,4,4,5,5,5,5], h: 'ประทับใจความสามัคคีและการทำงานเป็นทีมของผู้จัดงาน', imp: 'ควรมีจุดลงทะเบียนเพิ่มอีกโต๊ะเพื่อลดแถวรอช่วงเริ่มงาน' },
      { gender: 'ชาย', role: 'ผู้บริหาร', department: 'ฝ่ายบริหาร', ageGroup: '45–54 ปี', s: [5,5,5,5,5,5,5,4,5,5,5,5,5,5,5], h: 'จัดงานได้เป็นระเบียบ เรียบร้อย บุคลากรทุกคนมีรอยยิ้มและพลังใจดีมาก', imp: 'จัดดีมากแล้วครับ ปีหน้าควรคงมาตรฐานและเพิ่มกิจกรรมกลุ่มเชื่อมสัมพันธ์' },
      { gender: 'หญิง', role: 'ครูอัตราจ้าง', department: 'กลุ่มสาระฯ ศิลปะ', ageGroup: 'ต่ำกว่า 25 ปี', s: [4,5,5,4,5,5,5,4,4,3,5,4,5,5,5], h: 'เวทีตกแต่งธีมกรมท่า-ทองสวยหรูทันสมัยมากค่ะ ชอบมาก', imp: 'โต๊ะอาหารบางโซนเดินตักอาหารค่อนข้างแคบ' },
      { gender: 'ชาย', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ สุขศึกษาและพลศึกษา', ageGroup: '35–44 ปี', s: [5,5,4,5,5,5,4,5,5,5,4,5,4,5,5], h: 'เกมบนเวทีสนุกมาก ทุกคนมีส่วนร่วมและหัวเราะกันตลอดงาน', imp: 'อยากให้เพิ่มรางวัลปลอบใจเล็กๆ น้อยๆ สำหรับผู้ที่พลาดรางวัลใหญ่' },
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ การงานอาชีพ', ageGroup: '55 ปีขึ้นไป', s: [4,4,4,4,4,4,4,4,5,5,4,4,5,5,4], h: 'ดูแลครูอาวุโสดีมากค่ะ มีที่นั่งเหมาะสมและอาหารถูกปาก', imp: 'เสียงลำโพงช่วงกลางงานค่อนข้างดังเล็กน้อย อยากให้ปรับพอดีๆ' },
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ วิทยาศาสตร์และเทคโนโลยี', ageGroup: '25–34 ปี', s: [5,5,5,4,5,5,5,5,4,4,5,5,5,5,5], h: 'ระบบลงทะเบียนและประเมินผลออนไลน์ใช้งานง่าย รวดเร็วมากค่ะ', imp: 'อยากให้มีกิจกรรมสุ่มรางวัลจากแบบประเมินด้วยในปีหน้า' },
      { gender: 'ชาย', role: 'พนักงานราชการ', department: 'กลุ่มสาระฯ คณิตศาสตร์', ageGroup: '35–44 ปี', s: [4,4,5,4,4,4,4,3,4,4,4,4,4,5,4], h: 'บรรยากาศโดยรวมดีมาก ได้พบปะพี่ๆ น้องๆ หลายกลุ่มสาระฯ', imp: 'อยากให้เริ่มงานตรงเวลามากขึ้นเพื่อให้เลิกไม่ดึกเกินไป' },
      { gender: 'ไม่ระบุ', role: 'บุคลากรทางการศึกษา / เจ้าหน้าที่', department: 'งานสนับสนุน / สำนักงาน / งานบุคคล / อื่นๆ', ageGroup: '25–34 ปี', s: [5,4,5,5,4,5,5,4,5,4,5,5,5,5,5], h: 'ของรางวัลปีนี้จัดเต็มมาก ทีมงานยิ้มแย้มแจ่มใสตลอดงาน', imp: 'ไม่มีข้อติค่ะ อยากให้จัดกิจกรรมดีๆ แบบนี้ทุกปี' },
      { gender: 'หญิง', role: 'ข้าราชการครู', department: 'กลุ่มสาระฯ ภาษาต่างประเทศ', ageGroup: '35–44 ปี', s: [5,5,4,4,5,5,5,4,4,4,5,5,5,5,5], h: 'พิธีกรพูดเก่ง คุมบรรยากาศได้ดี ไม่มีช่วงเดดแอร์เลย', imp: 'เพิ่มเมนูอาหารมังสวิรัติหรือฮาลาลให้ชัดเจนอีกนิดจะดีเยี่ยมเลยค่ะ' }
    ];

    var baseTime = new Date();
    baseTime.setHours(baseTime.getHours() - 6);

    return samples.map(function (item, idx) {
      var ts = new Date(baseTime.getTime() + idx * 18 * 60000);
      var scores = {};
      for (var i = 0; i < 15; i++) {
        scores['Q' + (i + 1)] = item.s[i];
      }
      return {
        id: 'DEMO-' + (idx + 1),
        timestamp: ts.toISOString(),
        gender: item.gender,
        role: item.role,
        department: item.department,
        ageGroup: item.ageGroup,
        scores: scores,
        commentHighlight: item.h,
        commentImprove: item.imp,
        isDemo: true
      };
    });
  }

  // สร้างคำอธิบายใต้ตารางและบทสรุปตามรูปแบบรายงานวิจัยภาษาไทยอัตโนมัติ
  function buildResearchNarratives(stats, eventName) {
    var safeEvent = eventName || 'กิจกรรมปีใหม่';
    if (!stats || stats.totalRespondents === 0) {
      return {
        executive: 'ยังไม่มีข้อมูลผู้ตอบแบบประเมินความพึงพอใจสำหรับ' + safeEvent + ' เมื่อมีผู้เข้าร่วมกิจกรรมส่งแบบประเมินแล้ว ระบบจะสร้างบทสรุปผลการวิเคราะห์เชิงวิจัยให้โดยอัตโนมัติ',
        demographic: 'จากตารางที่ 1 ยังไม่มีข้อมูลผู้ตอบแบบประเมินความพึงพอใจในขณะนี้ เมื่อมีการบันทึกคำตอบเข้าสู่ระบบ ตารางและคำอธิบายเชิงสถิติจะแสดงผลโดยอัตโนมัติ',
        category: 'จากตารางที่ 2 ยังไม่มีข้อมูลคะแนนประเมินความพึงพอใจในแต่ละด้าน เมื่อมีผู้ตอบแบบประเมินแล้ว ระบบจะคำนวณค่าเฉลี่ย (x̄) ส่วนเบี่ยงเบนมาตรฐาน (S.D.) ค่าร้อยละ ระดับความพึงพอใจ และเรียงลำดับรายด้านให้โดยอัตโนมัติ',
        items: 'จากตารางที่ 3 ยังไม่มีข้อมูลคะแนนประเมินความพึงพอใจรายข้อ เมื่อมีผู้ตอบแบบประเมินแล้ว ระบบจะสรุปข้อที่มีค่าเฉลี่ยสูงสุดและต่ำสุดตามรูปแบบงานวิจัยให้โดยอัตโนมัติ'
      };
    }

    var pickTop = function (arr) {
      if (!arr || !arr.length) return null;
      return arr.slice().sort(function (a, b) { return b.count - a.count; })[0];
    };

    var n = stats.totalRespondents;
    var topGender = pickTop(stats.demographics.gender);
    var topRole = pickTop(stats.demographics.role);
    var topAge = pickTop(stats.demographics.ageGroup);
    var topDept = pickTop(stats.demographics.department);

    var rankedCats = stats.categoryStats
      .filter(function (c) { return c.n > 0; })
      .sort(function (a, b) { return b.mean - a.mean; });

    var topCat = rankedCats[0];
    var lowCat = rankedCats[rankedCats.length - 1];

    // 1) คำอธิบายใต้ตารางที่ 1 (ข้อมูลทั่วไป)
    var demoParts = [
      'จากตารางที่ 1 พบว่า ผู้ตอบแบบประเมินความพึงพอใจมีจำนวนทั้งสิ้น ' + n.toLocaleString('th-TH') + ' คน'
    ];
    if (topGender) {
      demoParts.push('จำแนกตามเพศ ส่วนใหญ่เป็นเพศ' + topGender.label + ' จำนวน ' + topGender.count + ' คน คิดเป็นร้อยละ ' + topGender.percent.toFixed(1));
    }
    if (topRole) {
      demoParts.push('จำแนกตามสถานะ ส่วนใหญ่เป็น' + topRole.label + ' จำนวน ' + topRole.count + ' คน คิดเป็นร้อยละ ' + topRole.percent.toFixed(1));
    }
    if (topAge) {
      demoParts.push('จำแนกตามช่วงอายุ ส่วนใหญ่อยู่ในช่วงอายุ ' + topAge.label + ' จำนวน ' + topAge.count + ' คน คิดเป็นร้อยละ ' + topAge.percent.toFixed(1));
    }
    if (topDept) {
      demoParts.push('และจำแนกตามฝ่าย/กลุ่มสาระการเรียนรู้ ส่วนใหญ่สังกัด' + topDept.label + ' จำนวน ' + topDept.count + ' คน คิดเป็นร้อยละ ' + topDept.percent.toFixed(1));
    }
    var demographicText = demoParts.join(' ');

    // 2) คำอธิบายใต้ตารางที่ 2 (สรุปรายด้านแบบวิจัย)
    var catOrderStr = rankedCats.map(function (c, i) {
      var prefix = i === 0 ? 'อันดับที่ 1 ได้แก่ ' : (i === 1 ? 'รองลงมาได้แก่ ' : 'อันดับที่ ' + (i + 1) + ' ได้แก่ ');
      return prefix + c.shortTitle + ' (x̄ = ' + c.mean.toFixed(2) + ', S.D. = ' + c.sd.toFixed(2) + ', ร้อยละ ' + c.percent.toFixed(1) + ')';
    }).join(' ');

    var categoryText =
      'จากตารางที่ 2 พบว่า ผู้ตอบแบบประเมินมีความพึงพอใจต่อการจัดกิจกรรมโดยภาพรวมอยู่ในระดับ' + stats.overallLevel +
      ' มีค่าเฉลี่ยเท่ากับ ' + stats.overallMean.toFixed(2) +
      ' ส่วนเบี่ยงเบนมาตรฐาน (S.D.) เท่ากับ ' + stats.overallSD.toFixed(2) +
      ' คิดเป็นร้อยละ ' + stats.overallPercent.toFixed(1) +
      ' เมื่อพิจารณาเป็นรายด้าน เรียงลำดับจากค่าเฉลี่ยสูงสุดไปต่ำสุด ' + catOrderStr +
      ' ทั้งนี้ทุกด้านอยู่ในระดับ' + (lowCat ? lowCat.level : stats.overallLevel) + (topCat && lowCat && topCat.level !== lowCat.level ? ' ถึง' + topCat.level : '') + '';

    // 3) คำอธิบายใต้ตารางที่ 3 (รายข้อ 15 ข้อ)
    var itemsText =
      'จากตารางที่ 3 เมื่อพิจารณาความพึงพอใจเป็นรายข้อทั้ง 15 ข้อ พบว่า ' +
      'ข้อที่มีค่าเฉลี่ยความพึงพอใจสูงสุด ได้แก่ ข้อเรื่อง "' + (stats.topItem ? stats.topItem.text : '-') + '"' +
      ' (x̄ = ' + (stats.topItem ? stats.topItem.mean.toFixed(2) : '-') +
      ', S.D. = ' + (stats.topItem ? stats.topItem.sd.toFixed(2) : '-') +
      ', ร้อยละ ' + (stats.topItem ? stats.topItem.percent.toFixed(1) : '-') +
      ') อยู่ในระดับ' + (stats.topItem ? stats.topItem.level : '-') +
      ' ส่วนข้อที่มีค่าเฉลี่ยต่ำสุดซึ่งสามารถนำไปพัฒนาต่อยอดได้ ได้แก่ ข้อเรื่อง "' + (stats.bottomItem ? stats.bottomItem.text : '-') + '"' +
      ' (x̄ = ' + (stats.bottomItem ? stats.bottomItem.mean.toFixed(2) : '-') +
      ', S.D. = ' + (stats.bottomItem ? stats.bottomItem.sd.toFixed(2) : '-') +
      ', ร้อยละ ' + (stats.bottomItem ? stats.bottomItem.percent.toFixed(1) : '-') +
      ') อยู่ในระดับ' + (stats.bottomItem ? stats.bottomItem.level : '-') +
      ' และเมื่อรวมคำตอบทั้งหมด พบว่ามีความพึงพอใจในระดับมาก–มากที่สุด คิดเป็นร้อยละ ' + stats.highSatisfactionPercent.toFixed(1);

    // 4) บทสรุปผู้บริหารหน้าแรก
    var executiveText =
      'ผลการประเมินความพึงพอใจ' + safeEvent + ' จากผู้ตอบแบบประเมินจำนวนทั้งสิ้น ' + n.toLocaleString('th-TH') + ' คน ' +
      'พบว่ามีความพึงพอใจโดยภาพรวมอยู่ในระดับ' + stats.overallLevel +
      ' (x̄ = ' + stats.overallMean.toFixed(2) + ', S.D. = ' + stats.overallSD.toFixed(2) + ', ร้อยละ ' + stats.overallPercent.toFixed(1) + ') ' +
      'โดยด้านที่ได้รับคะแนนสูงสุดคือ' + (topCat ? topCat.shortTitle + ' (x̄ = ' + topCat.mean.toFixed(2) + ')' : '-') +
      ' และมีข้อเสนอแนะเชิงคุณภาพจำนวน ' + (stats.comments.highlights.length + stats.comments.improvements.length) + ' รายการ ' +
      'สามารถใช้เป็นแนวทางในการพัฒนาการจัดกิจกรรมครั้งต่อไปให้มีประสิทธิภาพยิ่งขึ้น';

    return {
      executive: executiveText,
      demographic: demographicText,
      category: categoryText,
      items: itemsText
    };
  }

  return {
    interpretMean: interpretMean,
    calcMean: calcMean,
    calcStdDevSample: calcStdDevSample,
    analyze: analyze,
    buildResearchNarratives: buildResearchNarratives,
    generateDemoResponses: generateDemoResponses
  };
})();
