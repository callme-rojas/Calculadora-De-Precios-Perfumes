import React from 'react';

const ChartCard = ({ title, data, type, dataKey, xAxisKey }) => {
  if (!data || data.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        </div>
        <div className="card-body">
          <div className="flex items-center justify-center h-64 text-gray-500">
            No hay datos disponibles
          </div>
        </div>
      </div>
    );
  }

  const renderChart = () => {
    switch (type) {
      case 'line':
        return renderLineChart();
      case 'bar':
        return renderBarChart();
      case 'pie':
        return renderPieChart();
      case 'area':
        return renderAreaChart();
      default:
        return renderLineChart();
    }
  };

  const renderLineChart = () => {
    const maxValue = Math.max(...data.map(item => item[dataKey] || 0));
    const minValue = Math.min(...data.map(item => item[dataKey] || 0));
    const range = maxValue - minValue;

    return (
      <div className="h-64 flex items-end space-x-1">
        {data.map((item, index) => {
          const value = item[dataKey] || 0;
          const height = range > 0 ? ((value - minValue) / range) * 200 : 0;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-primary-500 rounded-t"
                style={{ height: `${height}px` }}
                title={`${item[xAxisKey]}: ${value}`}
              />
              <div className="text-xs text-gray-500 mt-2 transform -rotate-45 origin-left">
                {new Date(item[xAxisKey]).toLocaleDateString()}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderBarChart = () => {
    const maxValue = Math.max(...data.map(item => item[dataKey] || 0));

    return (
      <div className="h-64 flex items-end space-x-2">
        {data.slice(0, 5).map((item, index) => {
          const value = item[dataKey] || 0;
          const height = maxValue > 0 ? (value / maxValue) * 200 : 0;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-primary-500 rounded-t"
                style={{ height: `${height}px` }}
                title={`${item[xAxisKey]}: ${value}`}
              />
              <div className="text-xs text-gray-500 mt-2 text-center">
                {item[xAxisKey].length > 10 
                  ? `${item[xAxisKey].substring(0, 10)}...` 
                  : item[xAxisKey]
                }
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderPieChart = () => {
    const total = data.reduce((sum, item) => sum + (item[dataKey] || 0), 0);
    let currentAngle = 0;

    const colors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6B7280'
    ];

    return (
      <div className="h-64 flex items-center justify-center">
        <div className="relative w-48 h-48">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {data.map((item, index) => {
              const value = item[dataKey] || 0;
              const percentage = total > 0 ? (value / total) * 100 : 0;
              const angle = (percentage / 100) * 360;
              
              const x1 = 50 + 40 * Math.cos((currentAngle * Math.PI) / 180);
              const y1 = 50 + 40 * Math.sin((currentAngle * Math.PI) / 180);
              const x2 = 50 + 40 * Math.cos(((currentAngle + angle) * Math.PI) / 180);
              const y2 = 50 + 40 * Math.sin(((currentAngle + angle) * Math.PI) / 180);
              
              const largeArcFlag = angle > 180 ? 1 : 0;
              
              const pathData = [
                `M 50 50`,
                `L ${x1} ${y1}`,
                `A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                'Z'
              ].join(' ');

              currentAngle += angle;

              return (
                <path
                  key={index}
                  d={pathData}
                  fill={colors[index % colors.length]}
                  stroke="white"
                  strokeWidth="0.5"
                />
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const renderAreaChart = () => {
    const maxValue = Math.max(...data.map(item => item[dataKey] || 0));
    const minValue = Math.min(...data.map(item => item[dataKey] || 0));
    const range = maxValue - minValue;

    return (
      <div className="h-64 flex items-end space-x-1">
        {data.map((item, index) => {
          const value = item[dataKey] || 0;
          const height = range > 0 ? ((value - minValue) / range) * 200 : 0;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-gradient-to-t from-primary-500 to-primary-300 rounded-t"
                style={{ height: `${height}px` }}
                title={`${item[xAxisKey]}: ${value}`}
              />
              <div className="text-xs text-gray-500 mt-2 transform -rotate-45 origin-left">
                {new Date(item[xAxisKey]).toLocaleDateString()}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      </div>
      <div className="card-body">
        {renderChart()}
      </div>
    </div>
  );
};

export default ChartCard;




