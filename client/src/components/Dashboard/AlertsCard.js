import React from 'react';
import { 
  ExclamationTriangleIcon, 
  InformationCircleIcon, 
  CheckCircleIcon
} from '@heroicons/react/24/outline';

const AlertsCard = ({ alerts }) => {
  if (!alerts || alerts.length === 0) {
    return null;
  }

  const getAlertIcon = (severity) => {
    switch (severity) {
      case 'success':
        return CheckCircleIcon;
      case 'warning':
        return ExclamationTriangleIcon;
      case 'error':
        return ExclamationTriangleIcon;
      default:
        return InformationCircleIcon;
    }
  };

  const getAlertColor = (severity) => {
    switch (severity) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const getIconColor = (severity) => {
    switch (severity) {
      case 'success':
        return 'text-green-400';
      case 'warning':
        return 'text-yellow-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-blue-400';
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-lg font-medium text-gray-900">
          Alertas y Notificaciones
        </h3>
      </div>
      <div className="card-body p-0">
        <div className="space-y-0">
          {alerts.map((alert, index) => {
            const Icon = getAlertIcon(alert.severity);
            const colorClass = getAlertColor(alert.severity);
            const iconColor = getIconColor(alert.severity);

            return (
              <div
                key={index}
                className={`border-l-4 ${colorClass} p-4 ${
                  index < alerts.length - 1 ? 'border-b border-gray-200' : ''
                }`}
              >
                <div className="flex">
                  <div className="flex-shrink-0">
                    <Icon className={`h-5 w-5 ${iconColor}`} />
                  </div>
                  <div className="ml-3 flex-1">
                    <h4 className="text-sm font-medium">
                      {alert.title}
                    </h4>
                    <div className="mt-1 text-sm">
                      <p>{alert.message}</p>
                    </div>
                    {alert.data && alert.data.length > 0 && (
                      <div className="mt-2">
                        <details className="text-sm">
                          <summary className="cursor-pointer font-medium">
                            Ver detalles ({alert.data.length} items)
                          </summary>
                          <div className="mt-2 space-y-1">
                            {alert.data.slice(0, 3).map((item, itemIndex) => (
                              <div key={itemIndex} className="text-xs bg-white bg-opacity-50 p-2 rounded">
                                {item.name && item.brand ? (
                                  <span>{item.brand} - {item.name}</span>
                                ) : (
                                  <span>{JSON.stringify(item)}</span>
                                )}
                                {item.total_stock !== undefined && (
                                  <span className="ml-2 font-medium">
                                    (Stock: {item.total_stock})
                                  </span>
                                )}
                              </div>
                            ))}
                            {alert.data.length > 3 && (
                              <div className="text-xs text-gray-600">
                                ... y {alert.data.length - 3} más
                              </div>
                            )}
                          </div>
                        </details>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AlertsCard;

