// utils.js
/**
 * 同时计算每个类别的出现次数和值的总和
 * @param {Array} items - 对象数组
 * @param {string} key - 属性名称
 * @param {string} valueKey - 值属性名称
 * @returns {Array} - 包含类别、计数和总和的对象数组
 */
export function countAndSumBy(items, key, valueKey) {
    if (!Array.isArray(items)) {
      throw new TypeError('Expected items to be an array');
    }
  
    const resultMap = items.reduce((acc, item) => {
      // 将 valueKey 转换为数字
      const value = parseFloat(item[valueKey]);
      if (!acc[item[key]]) {
        acc[item[key]] = { count: 0, sum: 0 };
      }
      acc[item[key]].count += 1;
      if (!isNaN(value)) {
        acc[item[key]].sum += value;
      }
      return acc;
    }, {});
  
    return Object.entries(resultMap).map(([category, { count, sum }]) => ({
      category,
      count,
      sum
    }));
  }
  
  /**
 * 从对象数组中取出指定属性的值并组成新数组
 * @param {Array} items - 对象数组
 * @param {string} key - 属性名称
 * @returns {Array} - 包含指定属性值的数组
 */
export function pluck(items, key) {
  if (!Array.isArray(items)) {
      throw new TypeError('Expected items to be an array');
  }

  return items.map(item => item[key]);
}

// 示例用法
const data = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'Charlie' }
];

const names = pluck(data, 'name');
console.log(names); // 输出: ['Alice', 'Bob', 'Charlie']

/**
 * 对对象数组按属性值进行排序
 * @param {Array} array - 对象数组
 * @param {string} key - 用于排序的属性名称
 * @param {boolean} [ascending=true] - 是否按升序排序，默认为 true（升序）
 * @returns {Array} - 排序后的数组
 */
export function multiSortBy(array, keys, ascending = true) {
  return array.sort((a, b) => {
      for (let key of keys) {
          if (a[key] < b[key]) return ascending ? -1 : 1;
          if (a[key] > b[key]) return ascending ? 1 : -1;
      }
      return 0;
  });
}

// 示例用法
const data1 = [
  { name: 'Alice', age: 25, score: 90 },
  { name: 'Bob', age: 20, score: 95 },
  { name: 'Charlie', age: 25, score: 85 }
];

// 按 name 升序，然后按 age 升序
const sortedData = multiSortBy(data1, ['name', 'age']);
console.log(sortedData);

/**
 * 统计对象数组中每个可能的属性值组合的计数
 * @param {Array} items - 对象数组
 * @param {string} key1 - 第一个属性名称
 * @param {string} key2 - 第二个属性名称
 * @returns {Array} - 包含属性值组合和计数的对象数组
 */
export function countByPropertyCombinations(items, key1, key2) {
  if (!Array.isArray(items)) {
    throw new TypeError('Expected items to be an array');
  }

  const combinations = {};

  items.forEach(item => {
    const value1 = item[key1];
    const value2 = item[key2];
    const key = `${value1}_${value2}`;

    if (!combinations[key]) {
      combinations[key] = { [key1]: value1, [key2]: value2, count: 0 };
    }
    combinations[key].count += 1;
  });

  return Object.values(combinations);
}

// 示例数据
const data2 = [
  { name: 'Alice', age: 25, gender: 'female' },
  { name: 'Bob', age: 30, gender: 'male' },
  { name: 'Alice', age: 25, gender: 'female' },
  { name: 'Charlie', age: 25, gender: 'male' },
  { name: 'Alice', age: 25, gender: 'male' }
];

// 示例调用
const result = countByPropertyCombinations(data2, 'name', 'gender');
console.log(result);
/*
输出:
[
  { name: 'Alice', gender: 'female', count: 2 },
  { name: 'Bob', gender: 'male', count: 1 },
  { name: 'Charlie', gender: 'male', count: 1 },
  { name: 'Alice', gender: 'male', count: 1 }
]
*/
/**
 * 获取当前日期和时间，并格式化为 'yyyy-mm-dd hh-mm-ss'
 * @returns {string} - 格式化的日期时间字符串
 */
export function getFormattedDateTime() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}